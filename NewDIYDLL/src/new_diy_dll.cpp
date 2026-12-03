// [DIY打包模板] 此文件是网页打包器后续替换 JSON 与元数据的最小 DLL 载体。
// 当前只注册一个可进入的 Intro 场景和一条默认关卡列表项，不包含实际 βdiy 关卡差异。
#define WIN32_LEAN_AND_MEAN
#include <windows.h>

#include <cstring>

#include "PvzBetaHook.h"
#include "PvzModHost.h"
#include "extra_diy_list_config.h"
#include "extra_diy_list_registry.h"
#include "extra_diy_list_scene_image.h"

namespace {

constexpr DWORD kLawnAppUpdateHookAddress = 0x00453A50;
constexpr DWORD kDecodeMemoryPngAddress = 0x009625B0;
constexpr char kExtraDIYListModId[] = "cn.pvzbeta.extra_diy_list";
constexpr char kHookModId[] = "com.drxh.pvz_beta_hook";

HMODULE g_module = nullptr;
volatile LONG g_registrationState = 0; // 0=未注册，1=正在注册，2=完成
volatile LONG g_configurationState = 0; // 0=未同步，1=正在同步，2=完成
volatile LONG g_diyRegistrationState = 0; // 0=未注册，1=正在注册，2=完成
ExtraDIYListJsonConfigurationResult g_configuration{};
ExtraDIYListRegisterLevelFn g_registerLevel = nullptr;
ExtraDIYListPrepareJsonConfigurationFn g_prepareConfiguration = nullptr;
ExtraDIYListExtractDiyLevelFeatureFn g_extractDiyLevelFeature = nullptr;
ExtraDIYListRegisterSceneImageProviderFn g_registerSceneImageProvider = nullptr;
ExtraDIYListRegisterNativeResourceGroupFn g_registerNativeResourceGroup = nullptr;

// [DIY打包模板-PE 数据节] 强制链接器保留一个专用节表项。浏览器导出只扩展该节并让
// JSON/PNG 资源指向它，绝不尝试在用户 DLL 的 PE 节表中临时插入新节。
#if defined(__GNUC__)
__attribute__((section(".diybin"), used)) char g_diyPackageDataPlaceholder[1] = {0};
#else
char g_diyPackageDataPlaceholder[1] = {0};
#endif

// [DIY打包模板-场景贴图] JSON 的 Image(ID) 从 DLL 自己的 RCDATA 读取；
// 默认场景使用原生背景，因此当前没有预置图片资源，但后续打包器可直接写入任意数字 ID。
struct CachedSceneImage {
    WORD resourceId;
    void* image;
    LONG state; // 0=未用，1=加载中，2=可用，3=失败
};
constexpr int kMaxCachedSceneImages = 128;
CachedSceneImage g_sceneImages[kMaxCachedSceneImages]{};
using DecodeMemoryPngFn = void* (WINAPI*)(const void* bytes, DWORD byteCount);

// [DIY打包模板-贴图包格式] 浏览器将所有透明 PNG 连续写入 DIY_PACKAGE_IMAGES：
// 8 字节魔数、u16 版本、u16 数量，随后为 count 个 {u16 id,u32 offset,u32 size}。
// offset 相对于该资源起始处；字段均为小端。保留单个 RCDATA 回退，方便调试模板。
constexpr char kImageBundleMagic[] = "PVZDIMG1";
constexpr DWORD kImageBundleHeaderBytes = 12;
constexpr DWORD kImageBundleEntryBytes = 10;

WORD ReadLe16(const BYTE* bytes) {
    return static_cast<WORD>(bytes[0] | (static_cast<WORD>(bytes[1]) << 8));
}

DWORD ReadLe32(const BYTE* bytes) {
    return static_cast<DWORD>(bytes[0]) |
        (static_cast<DWORD>(bytes[1]) << 8) |
        (static_cast<DWORD>(bytes[2]) << 16) |
        (static_cast<DWORD>(bytes[3]) << 24);
}

// ExtraDIYList 字符串 ABI 使用 GBK；用字节表避免源码文件编码影响游戏内文字。
constexpr char kLevelName[] = {
    static_cast<char>(0xCE), static_cast<char>(0xB4), // 未
    static_cast<char>(0xC3), static_cast<char>(0xFC), // 命
    static_cast<char>(0xC3), static_cast<char>(0xFB), // 名
    static_cast<char>(0xB9), static_cast<char>(0xD8), // 关
    static_cast<char>(0xBF), static_cast<char>(0xA8), // 卡
    static_cast<char>(0xB0), static_cast<char>(0xFC), // 包
    '\0',
};
constexpr char kAuthor[] = {
    static_cast<char>(0xCE), static_cast<char>(0xB4), // 未
    static_cast<char>(0xD6), static_cast<char>(0xAA), // 知
    static_cast<char>(0xD7), static_cast<char>(0xF7), // 作
    static_cast<char>(0xD5), static_cast<char>(0xDF), // 者
    '\0',
};
constexpr char kDescription[] = {
    static_cast<char>(0xCE), static_cast<char>(0xB4), // 未
    static_cast<char>(0xD6), static_cast<char>(0xAA), // 知
    static_cast<char>(0xBC), static_cast<char>(0xF2), // 简
    static_cast<char>(0xBD), static_cast<char>(0xE9), // 介
    '\0',
};

constexpr char kVersion[] = "v0.0.1";
char g_levelName[256]{};
char g_author[256]{};
char g_version[96]{};
char g_description[512]{};

// [DIY打包模板-默认 JSON] 打包器后续只替换本 UTF-8 总 JSON 与元数据常量。
// 初始场景的唯一节点使用游戏已有的 IMAGE_CHALLENGE_BACKGROUND（800×600），
// 因此模板不嵌入任何贴图、图标或完整 βdiy 文件。
constexpr char kDefaultPackageJson[] = R"json({
  "config": {},
  "IntroMain": {"InitScenes": "Page01"},
  "Scenes": {
    "Page01": {
      "Background": {"image": [true, "0x006A780C", 0, [0, 0]]}
    }
  },
  "LeveL": {},
  "schemaVersion": 1
})json";

// [DIY打包模板-场景 JSON] 固定 RCDATA #3 允许浏览器直接写入制作器导出的 JSON。
// 为保持模板可独立运行，资源缺失或损坏时才回退到编译期的单背景 Page01。
const char* GetPackageJson(DWORD* outputByteCount) {
    if (outputByteCount == nullptr) return nullptr;
    const HRSRC resource = FindResourceW(g_module, MAKEINTRESOURCEW(3), MAKEINTRESOURCEW(10)); // RT_RCDATA
    const HGLOBAL loaded = resource == nullptr ? nullptr : LoadResource(g_module, resource);
    const DWORD size = resource == nullptr ? 0 : SizeofResource(g_module, resource);
    const char* const bytes = loaded == nullptr ? nullptr : static_cast<const char*>(LockResource(loaded));
    const char* const terminator = bytes == nullptr ? nullptr : static_cast<const char*>(std::memchr(bytes, '\0', size));
    if (bytes != nullptr && terminator != nullptr && terminator > bytes) {
        *outputByteCount = static_cast<DWORD>(terminator - bytes);
        return bytes;
    }
    *outputByteCount = static_cast<DWORD>(sizeof(kDefaultPackageJson) - 1U);
    return kDefaultPackageJson;
}

// [DIY打包模板-贴图资源读取] 先查浏览器写入的统一 PNG 包，再兼容单独 RCDATA。
// 这样 Image(ID) 不依赖游戏原生贴图地址，且只在首次绘制对应节点时解码。
bool FindPackageImageBytes(WORD resourceId, const void** outputBytes, DWORD* outputByteCount) {
    if (outputBytes == nullptr || outputByteCount == nullptr) return false;
    *outputBytes = nullptr;
    *outputByteCount = 0;
    const HRSRC bundle = FindResourceW(g_module, MAKEINTRESOURCEW(4), MAKEINTRESOURCEW(10)); // RT_RCDATA
    const HGLOBAL loaded = bundle == nullptr ? nullptr : LoadResource(g_module, bundle);
    const DWORD size = bundle == nullptr ? 0 : SizeofResource(g_module, bundle);
    const BYTE* const bytes = loaded == nullptr ? nullptr : static_cast<const BYTE*>(LockResource(loaded));
    if (bytes != nullptr && size >= kImageBundleHeaderBytes &&
        std::memcmp(bytes, kImageBundleMagic, sizeof(kImageBundleMagic) - 1U) == 0 &&
        ReadLe16(bytes + 8) == 1) {
        const WORD count = ReadLe16(bytes + 10);
        const ULONGLONG tableEnd = static_cast<ULONGLONG>(kImageBundleHeaderBytes) +
            static_cast<ULONGLONG>(count) * kImageBundleEntryBytes;
        if (tableEnd <= size) {
            for (WORD index = 0; index < count; ++index) {
                const BYTE* const entry = bytes + kImageBundleHeaderBytes + index * kImageBundleEntryBytes;
                if (ReadLe16(entry) != resourceId) continue;
                const DWORD offset = ReadLe32(entry + 2);
                const DWORD byteCount = ReadLe32(entry + 6);
                if (byteCount != 0 && offset >= tableEnd &&
                    static_cast<ULONGLONG>(offset) + byteCount <= size) {
                    *outputBytes = bytes + offset;
                    *outputByteCount = byteCount;
                    return true;
                }
                return false;
            }
        }
    }
    const HRSRC resource = FindResourceW(g_module, MAKEINTRESOURCEW(resourceId), MAKEINTRESOURCEW(10));
    const HGLOBAL resourceLoaded = resource == nullptr ? nullptr : LoadResource(g_module, resource);
    const DWORD resourceSize = resource == nullptr ? 0 : SizeofResource(g_module, resource);
    const void* const resourceBytes = resourceLoaded == nullptr ? nullptr : LockResource(resourceLoaded);
    if (resourceBytes == nullptr || resourceSize == 0) return false;
    *outputBytes = resourceBytes;
    *outputByteCount = resourceSize;
    return true;
}

// [DIY打包模板-关卡缩略图] 缩略图是 ExtraDIYList 自己在列表首次绘制时按 80×70 解码的
// PNG；只有资源实际是 PNG 时才传入模块和编号，让空模板继续使用默认图标。
bool HasPackageThumbnail() {
    static constexpr BYTE kPngMagic[] = {137, 80, 78, 71, 13, 10, 26, 10};
    const HRSRC resource = FindResourceW(g_module, MAKEINTRESOURCEW(5), MAKEINTRESOURCEW(10));
    const HGLOBAL loaded = resource == nullptr ? nullptr : LoadResource(g_module, resource);
    const DWORD size = resource == nullptr ? 0 : SizeofResource(g_module, resource);
    const BYTE* const bytes = loaded == nullptr ? nullptr : static_cast<const BYTE*>(LockResource(loaded));
    return bytes != nullptr && size >= sizeof(kPngMagic) && std::memcmp(bytes, kPngMagic, sizeof(kPngMagic)) == 0;
}

// [DIY打包模板-Image(ID)] ExtraDIYList 在绘制路径调用本回调；PNG 解码也只发生在游戏主线程。
void* WINAPI GetPackageSceneImage(WORD resourceId) {
    if (resourceId == 0) return nullptr;
    CachedSceneImage* slot = nullptr;
    for (CachedSceneImage& candidate : g_sceneImages) {
        if (candidate.resourceId == resourceId) {
            slot = &candidate;
            break;
        }
        if (slot == nullptr && candidate.resourceId == 0) slot = &candidate;
    }
    if (slot == nullptr) return nullptr;
    if (slot->resourceId == 0) slot->resourceId = resourceId;
    if (InterlockedCompareExchange(&slot->state, 2, 2) == 2) return slot->image;
    if (InterlockedCompareExchange(&slot->state, 1, 0) != 0) return nullptr;
    const void* bytes = nullptr;
    DWORD byteCount = 0;
    slot->image = !FindPackageImageBytes(resourceId, &bytes, &byteCount)
        ? nullptr
        : reinterpret_cast<DecodeMemoryPngFn>(kDecodeMemoryPngAddress)(bytes, byteCount);
    InterlockedExchange(&slot->state, slot->image == nullptr ? 3 : 2);
    return slot->image;
}

// [DIY打包模板-显示元数据] 浏览器覆写 RCDATA #2 后，DLL 在注册前读取 UTF-8 文本并
// 转为游戏列表所需的 GBK。字段缺失或损坏时安全回退到默认“未知”信息。
bool CopyUtf8AsGbk(const char* source, size_t sourceLength, char* destination, size_t destinationSize) {
    if (source == nullptr || destination == nullptr || destinationSize == 0 || sourceLength == 0 ||
        sourceLength >= 512) return false;
    const int wideLength = MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, source,
                                                static_cast<int>(sourceLength), nullptr, 0);
    if (wideLength <= 0) return false;
    wchar_t wide[512]{};
    if (MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, source,
                            static_cast<int>(sourceLength), wide, wideLength) != wideLength) return false;
    const int byteLength = WideCharToMultiByte(936, 0, wide, wideLength, nullptr, 0, nullptr, nullptr);
    if (byteLength <= 0 || static_cast<size_t>(byteLength) >= destinationSize) return false;
    if (WideCharToMultiByte(936, 0, wide, wideLength, destination, byteLength, nullptr, nullptr) != byteLength) return false;
    destination[byteLength] = '\0';
    return true;
}

void CopyFallbackMetadata() {
    std::memcpy(g_levelName, kLevelName, sizeof(kLevelName));
    std::memcpy(g_author, kAuthor, sizeof(kAuthor));
    std::memcpy(g_version, kVersion, sizeof(kVersion));
    std::memcpy(g_description, kDescription, sizeof(kDescription));
}

bool ReadMetadataValue(const char* bytes, size_t byteCount, const char* key,
                       const char** value, size_t* valueLength) {
    if (bytes == nullptr || key == nullptr || value == nullptr || valueLength == nullptr) return false;
    const size_t keyLength = std::strlen(key);
    size_t lineBegin = 0;
    while (lineBegin < byteCount) {
        size_t lineEnd = lineBegin;
        while (lineEnd < byteCount && bytes[lineEnd] != '\n' && bytes[lineEnd] != '\0') ++lineEnd;
        if (lineEnd > lineBegin + keyLength && std::memcmp(bytes + lineBegin, key, keyLength) == 0 &&
            bytes[lineBegin + keyLength] == '=') {
            size_t end = lineEnd;
            if (end > lineBegin && bytes[end - 1U] == '\r') --end;
            *value = bytes + lineBegin + keyLength + 1U;
            *valueLength = end - lineBegin - keyLength - 1U;
            return *valueLength > 0;
        }
        if (lineEnd == byteCount || bytes[lineEnd] == '\0') break;
        lineBegin = lineEnd + 1U;
    }
    return false;
}

void LoadPackageMetadata() {
    CopyFallbackMetadata();
    const HRSRC resource = FindResourceW(g_module, MAKEINTRESOURCEW(2), L"DIY_PACKAGE_METADATA");
    const HGLOBAL loaded = resource == nullptr ? nullptr : LoadResource(g_module, resource);
    const DWORD size = resource == nullptr ? 0 : SizeofResource(g_module, resource);
    const char* const bytes = loaded == nullptr ? nullptr : static_cast<const char*>(LockResource(loaded));
    if (bytes == nullptr || size == 0) return;
    const char* value = nullptr;
    size_t valueLength = 0;
    if (ReadMetadataValue(bytes, size, "Name", &value, &valueLength)) (void)CopyUtf8AsGbk(value, valueLength, g_levelName, sizeof(g_levelName));
    if (ReadMetadataValue(bytes, size, "Author", &value, &valueLength)) (void)CopyUtf8AsGbk(value, valueLength, g_author, sizeof(g_author));
    if (ReadMetadataValue(bytes, size, "Version", &value, &valueLength)) (void)CopyUtf8AsGbk(value, valueLength, g_version, sizeof(g_version));
    if (ReadMetadataValue(bytes, size, "Description", &value, &valueLength)) (void)CopyUtf8AsGbk(value, valueLength, g_description, sizeof(g_description));
}

// [DIY打包模板-运行时 JSON 索引] 模板不能带入 STL 静态运行库；以下是固定缓冲的 JSON
// 读取器，只读取根对象中的 LeveL 与 NativeResourceGroups，避免模板因容器实现而膨胀。
bool IsJsonWhitespace(char value) {
    return value == ' ' || value == '\t' || value == '\r' || value == '\n';
}

bool SkipJsonString(const char* bytes, size_t byteCount, size_t* cursor,
                    char* output = nullptr, size_t outputSize = 0) {
    if (bytes == nullptr || cursor == nullptr || *cursor >= byteCount || bytes[*cursor] != '"') return false;
    ++*cursor;
    size_t outputLength = 0;
    if (output != nullptr) {
        if (outputSize == 0) return false;
        output[0] = '\0';
    }
    while (*cursor < byteCount) {
        char current = bytes[(*cursor)++];
        if (current == '"') {
            if (output != nullptr) output[outputLength] = '\0';
            return true;
        }
        if (current == '\\') {
            if (*cursor >= byteCount) return false;
            const char escaped = bytes[(*cursor)++];
            switch (escaped) {
            case '"': current = '"'; break;
            case '\\': current = '\\'; break;
            case '/': current = '/'; break;
            case 'b': current = '\b'; break;
            case 'f': current = '\f'; break;
            case 'n': current = '\n'; break;
            case 'r': current = '\r'; break;
            case 't': current = '\t'; break;
            // 导出器正常保留 UTF-8 名称；手工写入 \\u 转义时拒绝，避免错误匹配关卡名。
            default: return false;
            }
        } else if (static_cast<unsigned char>(current) < 0x20) {
            return false;
        }
        if (output != nullptr) {
            if (outputLength + 1U >= outputSize) return false;
            output[outputLength++] = current;
        }
    }
    return false;
}

void SkipJsonWhitespace(const char* bytes, size_t byteCount, size_t* cursor) {
    while (*cursor < byteCount && IsJsonWhitespace(bytes[*cursor])) ++*cursor;
}

bool SkipJsonValue(const char* bytes, size_t byteCount, size_t* cursor) {
    SkipJsonWhitespace(bytes, byteCount, cursor);
    if (*cursor >= byteCount) return false;
    if (bytes[*cursor] == '"') return SkipJsonString(bytes, byteCount, cursor);
    if (bytes[*cursor] != '{' && bytes[*cursor] != '[') {
        const size_t begin = *cursor;
        while (*cursor < byteCount && bytes[*cursor] != ',' && bytes[*cursor] != '}' && bytes[*cursor] != ']') ++*cursor;
        return *cursor > begin;
    }
    const char opening = bytes[(*cursor)++];
    const char closing = opening == '{' ? '}' : ']';
    int depth = 1;
    while (*cursor < byteCount && depth > 0) {
        if (bytes[*cursor] == '"') {
            if (!SkipJsonString(bytes, byteCount, cursor)) return false;
            continue;
        }
        const char current = bytes[(*cursor)++];
        if (current == opening) ++depth;
        else if (current == closing) --depth;
        else if (current == '{' || current == '[') {
            --*cursor;
            if (!SkipJsonValue(bytes, byteCount, cursor)) return false;
        }
    }
    return depth == 0;
}

bool FindRootJsonValue(const char* bytes, size_t byteCount, const char* wantedKey,
                       char wantedOpening, size_t* valueBegin, size_t* valueEnd) {
    if (bytes == nullptr || wantedKey == nullptr || valueBegin == nullptr || valueEnd == nullptr) return false;
    size_t cursor = 0;
    SkipJsonWhitespace(bytes, byteCount, &cursor);
    if (cursor >= byteCount || bytes[cursor++] != '{') return false;
    for (;;) {
        SkipJsonWhitespace(bytes, byteCount, &cursor);
        if (cursor >= byteCount) return false;
        if (bytes[cursor] == '}') return false;
        char key[64]{};
        if (!SkipJsonString(bytes, byteCount, &cursor, key, sizeof(key))) return false;
        SkipJsonWhitespace(bytes, byteCount, &cursor);
        if (cursor >= byteCount || bytes[cursor++] != ':') return false;
        SkipJsonWhitespace(bytes, byteCount, &cursor);
        const size_t begin = cursor;
        if (!SkipJsonValue(bytes, byteCount, &cursor)) return false;
        if (std::strcmp(key, wantedKey) == 0) {
            if (begin >= byteCount || bytes[begin] != wantedOpening) return false;
            *valueBegin = begin;
            *valueEnd = cursor;
            return true;
        }
        SkipJsonWhitespace(bytes, byteCount, &cursor);
        if (cursor >= byteCount || bytes[cursor] == '}') return false;
        if (bytes[cursor++] != ',') return false;
    }
}

void CopyFallbackModId(char* output, size_t outputSize) {
    if (output == nullptr || outputSize == 0) return;
    const char fallback[] = "com.pvzbeta.new_diy_dll";
    const size_t length = sizeof(fallback);
    if (length > outputSize) {
        output[0] = '\0';
        return;
    }
    std::memcpy(output, fallback, length);
}

bool ReadPackageModId(char* output, size_t outputSize) {
    if (output == nullptr || outputSize == 0) return false;
    CopyFallbackModId(output, outputSize);
    const HRSRC resource = FindResourceW(g_module, MAKEINTRESOURCEW(1), L"PVZMOD_INFO");
    const HGLOBAL loaded = resource == nullptr ? nullptr : LoadResource(g_module, resource);
    const DWORD size = resource == nullptr ? 0 : SizeofResource(g_module, resource);
    const char* const bytes = loaded == nullptr ? nullptr : static_cast<const char*>(LockResource(loaded));
    const char* value = nullptr;
    size_t valueLength = 0;
    if (bytes == nullptr || !ReadMetadataValue(bytes, size, "ModID", &value, &valueLength) ||
        valueLength == 0 || valueLength >= outputSize) return true;
    for (size_t index = 0; index < valueLength; ++index) {
        const unsigned char current = static_cast<unsigned char>(value[index]);
        if (!((current >= 'A' && current <= 'Z') || (current >= 'a' && current <= 'z') ||
              (current >= '0' && current <= '9') || current == '.' || current == '_' || current == '-')) return true;
    }
    std::memcpy(output, value, valueLength);
    output[valueLength] = '\0';
    return true;
}

bool AppendWideText(wchar_t* destination, size_t destinationSize, const wchar_t* suffix) {
    if (destination == nullptr || suffix == nullptr || destinationSize == 0) return false;
    size_t destinationLength = 0;
    while (destinationLength < destinationSize && destination[destinationLength] != L'\0') ++destinationLength;
    if (destinationLength == destinationSize) return false;
    size_t suffixLength = 0;
    while (suffix[suffixLength] != L'\0') ++suffixLength;
    if (destinationLength + suffixLength >= destinationSize) return false;
    std::memcpy(destination + destinationLength, suffix, (suffixLength + 1U) * sizeof(wchar_t));
    return true;
}

bool BuildDiyLevelSavePath(const char* modId, DWORD ordinal, wchar_t* output, size_t outputSize) {
    if (modId == nullptr || output == nullptr || outputSize == 0) return false;
    wchar_t root[MAX_PATH]{};
    const DWORD length = GetModuleFileNameW(nullptr, root, MAX_PATH);
    if (length == 0 || length >= MAX_PATH) return false;
    size_t slash = length;
    while (slash > 0 && root[slash - 1U] != L'\\' && root[slash - 1U] != L'/') --slash;
    if (slash == 0) return false;
    root[slash - 1U] = L'\0';
    wchar_t modWide[128]{};
    if (MultiByteToWideChar(CP_ACP, 0, modId, -1, modWide, static_cast<int>(sizeof(modWide) / sizeof(modWide[0]))) <= 0) return false;
    wchar_t saveDirectory[MAX_PATH]{};
    wchar_t modDirectory[MAX_PATH + 128]{};
    wchar_t levelDirectory[MAX_PATH + 160]{};
    std::memcpy(saveDirectory, root, (length + 1U) * sizeof(wchar_t));
    if (!AppendWideText(saveDirectory, sizeof(saveDirectory) / sizeof(saveDirectory[0]), L"\\save")) return false;
    std::memcpy(modDirectory, saveDirectory, (sizeof(saveDirectory) / sizeof(saveDirectory[0])) * sizeof(wchar_t));
    if (!AppendWideText(modDirectory, sizeof(modDirectory) / sizeof(modDirectory[0]), L"\\") ||
        !AppendWideText(modDirectory, sizeof(modDirectory) / sizeof(modDirectory[0]), modWide)) return false;
    std::memcpy(levelDirectory, modDirectory, (sizeof(modDirectory) / sizeof(modDirectory[0])) * sizeof(wchar_t));
    if (!AppendWideText(levelDirectory, sizeof(levelDirectory) / sizeof(levelDirectory[0]), L"\\levelsave")) return false;
    if ((CreateDirectoryW(saveDirectory, nullptr) == FALSE && GetLastError() != ERROR_ALREADY_EXISTS) ||
        (CreateDirectoryW(modDirectory, nullptr) == FALSE && GetLastError() != ERROR_ALREADY_EXISTS) ||
        (CreateDirectoryW(levelDirectory, nullptr) == FALSE && GetLastError() != ERROR_ALREADY_EXISTS)) return false;
    wchar_t number[16]{};
    DWORD value = ordinal + 1U;
    size_t digitCount = 0;
    do { number[digitCount++] = static_cast<wchar_t>(L'0' + (value % 10U)); value /= 10U; } while (value != 0 && digitCount < 15U);
    for (size_t left = 0; left < digitCount / 2U; ++left) { const wchar_t temporary = number[left]; number[left] = number[digitCount - left - 1U]; number[digitCount - left - 1U] = temporary; }
    output[0] = L'\0';
    if (!AppendWideText(output, outputSize, levelDirectory) || !AppendWideText(output, outputSize, L"\\level_") ||
        !AppendWideText(output, outputSize, number) || !AppendWideText(output, outputSize, L".dat")) return false;
    return true;
}

// [DIY打包模板-关卡注册] LeveL 的每一项都必须在 NewGame 前实际登记到 Hook；
// 只注册列表项会让 Intro 按钮看似可点、却永远无法进入关卡。
bool RegisterPackageDiyLevels(const char* json, DWORD jsonByteCount) {
    if (InterlockedCompareExchange(&g_diyRegistrationState, 2, 2) == 2) return true;
    if (InterlockedCompareExchange(&g_diyRegistrationState, 1, 0) != 0) return false;
    size_t begin = 0;
    size_t end = 0;
    if (!FindRootJsonValue(json, jsonByteCount, "LeveL", '{', &begin, &end)) {
        InterlockedExchange(&g_diyRegistrationState, 0);
        return false;
    }
    char modId[128]{};
    if (!ReadPackageModId(modId, sizeof(modId))) { InterlockedExchange(&g_diyRegistrationState, 0); return false; }
    size_t cursor = begin + 1U;
    DWORD index = 0;
    NewDIYLeveLFn newDiyLevel = nullptr;
    while (cursor < end) {
        SkipJsonWhitespace(json, end, &cursor);
        if (cursor < end && json[cursor] == '}') break;
        char levelName[512]{};
        if (!SkipJsonString(json, end, &cursor, levelName, sizeof(levelName))) { InterlockedExchange(&g_diyRegistrationState, 0); return false; }
        SkipJsonWhitespace(json, end, &cursor);
        if (cursor >= end || json[cursor++] != ':') { InterlockedExchange(&g_diyRegistrationState, 0); return false; }
        if (!SkipJsonValue(json, end, &cursor)) { InterlockedExchange(&g_diyRegistrationState, 0); return false; }
        if (newDiyLevel == nullptr) {
            const HMODULE hookModule = PvzModFindLoadedModule(kHookModId);
            newDiyLevel = hookModule == nullptr ? nullptr : reinterpret_cast<NewDIYLeveLFn>(GetProcAddress(hookModule, "NewDIYLeveL"));
            if (newDiyLevel == nullptr || g_extractDiyLevelFeature == nullptr) { InterlockedExchange(&g_diyRegistrationState, 0); return false; }
        }
        DWORD featureBytes = 0;
        if (!g_extractDiyLevelFeature(json, jsonByteCount, levelName, nullptr, 0, &featureBytes) || featureBytes == 0) {
            InterlockedExchange(&g_diyRegistrationState, 0);
            return false;
        }
        char* const feature = static_cast<char*>(HeapAlloc(GetProcessHeap(), HEAP_ZERO_MEMORY, static_cast<SIZE_T>(featureBytes) + 1U));
        if (feature == nullptr || !g_extractDiyLevelFeature(json, jsonByteCount, levelName, feature, featureBytes + 1U, nullptr)) {
            if (feature != nullptr) HeapFree(GetProcessHeap(), 0, feature);
            InterlockedExchange(&g_diyRegistrationState, 0);
            return false;
        }
        wchar_t savePath[MAX_PATH + 256]{};
        const PvzBetaDiyLevelFeature definition{sizeof(PvzBetaDiyLevelFeature), feature, featureBytes};
        const bool registered = BuildDiyLevelSavePath(modId, index, savePath, sizeof(savePath) / sizeof(savePath[0])) &&
            newDiyLevel(levelName, savePath, &definition) != nullptr;
        HeapFree(GetProcessHeap(), 0, feature);
        if (!registered) {
            InterlockedExchange(&g_diyRegistrationState, 0);
            return false;
        }
        ++index;
        SkipJsonWhitespace(json, end, &cursor);
        if (cursor < end && json[cursor] == '}') break;
        if (cursor >= end || json[cursor++] != ',') { InterlockedExchange(&g_diyRegistrationState, 0); return false; }
    }
    InterlockedExchange(&g_diyRegistrationState, 2);
    return true;
}

// [DIY资源组登记] 包 DLL 只在游戏线程同步阶段把名称交给 ExtraDIYList；不在此处调用
// LawnApp 资源加载函数。ExtraDIYList 会等主菜单稳定后统一加载，避免启动音效资源尚未就绪。
bool RegisterPackageNativeResourceGroups(const char* json, DWORD jsonByteCount) {
    size_t begin = 0;
    size_t end = 0;
    // 未使用原生贴图的工程没有该键，属于正常情况。
    if (!FindRootJsonValue(json, jsonByteCount, "NativeResourceGroups", '[', &begin, &end)) return true;
    // [DIY打包兼容-资源组登记] 旧版 ExtraDIYList 尚未导出资源组登记接口；
    // 它不能阻止整个包注册，缺失时只跳过延迟加载提示，仍让已可用的原生资源与包内贴图正常工作。
    if (g_registerNativeResourceGroup == nullptr) return true;
    size_t cursor = begin + 1U;
    while (cursor < end) {
        SkipJsonWhitespace(json, end, &cursor);
        if (cursor < end && json[cursor] == ']') return true;
        char groupName[128]{};
        if (!SkipJsonString(json, end, &cursor, groupName, sizeof(groupName)) ||
            groupName[0] == '\0' || !g_registerNativeResourceGroup(groupName)) return false;
        SkipJsonWhitespace(json, end, &cursor);
        if (cursor < end && json[cursor] == ']') return true;
        if (cursor >= end || json[cursor++] != ',') return false;
    }
    return false;
}

// [DIY打包模板-依赖解析] 依赖声明只能约束加载顺序，不能保证首个游戏帧中所有导出
// 都已经稳定可用。每一帧重试到接口齐全为止，避免一次过早失败导致关卡列表永久为空。
bool ResolveExtraDIYListDependency() {
    if (g_registerLevel != nullptr && g_prepareConfiguration != nullptr &&
        g_extractDiyLevelFeature != nullptr && g_registerSceneImageProvider != nullptr) return true;
    const HMODULE listModule = PvzModFindLoadedModule(kExtraDIYListModId);
    if (listModule == nullptr) return false;
    g_prepareConfiguration =
        reinterpret_cast<ExtraDIYListPrepareJsonConfigurationFn>(
            GetProcAddress(listModule, "ExtraDIYList_PrepareJsonConfiguration"));
    g_registerLevel =
        reinterpret_cast<ExtraDIYListRegisterLevelFn>(
            GetProcAddress(listModule, "ExtraDIYList_RegisterLevel"));
    g_extractDiyLevelFeature =
        reinterpret_cast<ExtraDIYListExtractDiyLevelFeatureFn>(
            GetProcAddress(listModule, "ExtraDIYList_ExtractDiyLevelFeature"));
    g_registerSceneImageProvider =
        reinterpret_cast<ExtraDIYListRegisterSceneImageProviderFn>(
            GetProcAddress(listModule, "ExtraDIYList_RegisterSceneImageProvider"));
    g_registerNativeResourceGroup =
        reinterpret_cast<ExtraDIYListRegisterNativeResourceGroupFn>(
            GetProcAddress(listModule, "ExtraDIYList_RegisterNativeResourceGroup"));
    // [DIY打包兼容-最小 API 集] RegisterNativeResourceGroup 是后加的可选导出；
    // 不能因运行中的旧版 ExtraDIYList 缺少它而放弃整个关卡包注册。
    return g_prepareConfiguration != nullptr && g_registerLevel != nullptr &&
        g_extractDiyLevelFeature != nullptr && g_registerSceneImageProvider != nullptr;
}

void SynchronizeDefaultPackageOnGameThread() {
    if (InterlockedCompareExchange(&g_configurationState, 2, 2) != 2) {
        if (InterlockedCompareExchange(&g_configurationState, 1, 0) != 0) return;
        if (!ResolveExtraDIYListDependency()) {
            InterlockedExchange(&g_configurationState, 0);
            return;
        }
        DWORD jsonByteCount = 0;
        const char* const json = GetPackageJson(&jsonByteCount);
        g_configuration = {};
        g_configuration.structureSize = sizeof(g_configuration);
        if (json == nullptr || jsonByteCount == 0 ||
            !g_prepareConfiguration(g_module, json, jsonByteCount, &g_configuration) ||
            !g_registerSceneImageProvider(g_module, GetPackageSceneImage) ||
            !RegisterPackageNativeResourceGroups(json, jsonByteCount) ||
            !RegisterPackageDiyLevels(json, jsonByteCount)) {
            InterlockedExchange(&g_configurationState, 0);
            return;
        }
        LoadPackageMetadata();
        InterlockedExchange(&g_configurationState, 2);
    }
    if (InterlockedCompareExchange(&g_registrationState, 2, 2) == 2 ||
        InterlockedCompareExchange(&g_registrationState, 1, 0) != 0) return;
    // 已选择图标时传入 DLL 自身 #5 PNG；ExtraDIYList 延迟解码，因此不把 DDImage* 跨 DLL 缓存。
    const bool hasThumbnail = HasPackageThumbnail();
    const ExtraDIYListLevelDefinition definition{
        g_levelName,
        g_author,
        g_version,
        g_description,
        g_configuration.hasConfiguration ? g_configuration.configurationFile : nullptr,
        nullptr,
        hasThumbnail ? g_module : nullptr,
        static_cast<WORD>(hasThumbnail ? 5 : 0),
    };
    InterlockedExchange(&g_registrationState, g_registerLevel(&definition) != FALSE ? 2 : 0);
}

// [DIY打包模板-游戏线程注册] 禁止在 DllMain 调用 ExtraDIYList 的配置或注册接口；
// 启动器加载完全部依赖后，由游戏主线程的稳定更新点完成一次初始化。
void WINAPI RegisterDefaultPackageCallback(PvzBetaHookRegisters*) {
    SynchronizeDefaultPackageOnGameThread();
}

bool RegisterGameThreadCallback() {
    const HMODULE hookModule = PvzModFindLoadedModule(kHookModId);
    const auto addHook = hookModule == nullptr ? nullptr :
        reinterpret_cast<PvzBetaHookAddHookFn>(GetProcAddress(hookModule, "PvzBetaHook_AddHook"));
    return addHook != nullptr && addHook(g_module,
        reinterpret_cast<void*>(kLawnAppUpdateHookAddress),
        RegisterDefaultPackageCallback) != FALSE;
}

} // namespace

BOOL WINAPI DllMain(HINSTANCE instance, DWORD reason, LPVOID) {
    if (reason == DLL_PROCESS_ATTACH) {
        g_module = instance;
        DisableThreadLibraryCalls(instance);
        RegisterGameThreadCallback();
    }
    return TRUE;
}
