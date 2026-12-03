#pragma once

#include <windows.h>

// 游戏内图片对象；这里只需保留不完整类型，跨 DLL 传递的 ABI 仍为一个指针。
struct DDImage;

// 一条可显示在 ExtraDIYList 中的关卡元数据。字符串为以 \0 结尾的 GBK/ASCII，
// 由注册者保持在 DLL 生命周期内有效；所有字节长度均由注册表自动计算。
struct ExtraDIYListLevelDefinition {
    const char* levelName;
    const char* author;
    const char* version;
    const char* description;
    // 可选的关卡配置文件标识。当前仅据此决定是否显示“配置”按钮，
    // 后续读取配置时沿用这个字段，不再改动注册接口。
    const char* configurationFile;
    // 可选的已加载 DDImage*。由注册方保持有效；为空时使用整合包默认缩略图。
    // 不使用 DLL 内部资源 ID，避免其他 Mod 无法引用本 DLL 的资源表。
    DDImage* thumbnailDdImage;
    // 若尚未处于可安全解码游戏贴图的时机，可传入注册 DLL 自己的 80×70 PNG RCDATA
    // 资源。列表在首次需要绘制时才解码，资源 DLL 在关卡注册期间必须保持已加载。
    HMODULE thumbnailResourceModule;
    WORD thumbnailResourceId;
};

// 注册表在场景进入前完成填写；正式版将由外部 Mod 的元数据接入替代。
bool RegisterExtraDIYListLevel(const ExtraDIYListLevelDefinition& definition);
void ClearExtraDIYListLevels();
int GetExtraDIYListLevelCount();
const ExtraDIYListLevelDefinition* GetExtraDIYListLevel(int index);

// 给内部 UI 使用的自动长度计算；Mod 注册时不需要填写任何字节长度。
DWORD GetExtraDIYListTextByteCount(const char* text);

// 外部 Mod 经 GetProcAddress 取得的注册入口。definition 仅在调用期间读取；字符串、
// DDImage 与缩略图资源模块仍须在关卡注册期间保持有效。
extern "C" BOOL WINAPI ExtraDIYList_RegisterLevel(
    const ExtraDIYListLevelDefinition* definition);
