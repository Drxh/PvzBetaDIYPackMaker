#pragma once

#include <windows.h>

#include <string>

#include "extra_diy_list_registry.h"

// JSON 配置同步的结果。调用前 structureSize 必须设为 sizeof 本结构。
// configurationFile 为交给关卡注册表的相对 ANSI 路径，按 ModID 稳定生成
// （例如 ModID=com.example.demo 对应 config\\com_example_demo.json）。
struct ExtraDIYListJsonConfigurationResult {
    DWORD structureSize;
    BOOL hasConfiguration;
    BOOL fileChanged;
    char configurationFile[MAX_PATH];
};

// 总 JSON 的 Data / Save 数值变量类型。
enum class ExtraDIYListDataType : DWORD {
    Invalid = 0,
    Integer,
    Boolean,
    Float,
};

struct ExtraDIYListDataValue {
    ExtraDIYListDataType type;
    LONG integerValue;
    BOOL booleanValue;
    float floatValue;
};

// 从注册 DLL 的文件名派生 .\\config\\<DLL 名>.json。jsonScript 必须是精确长度的 UTF-8
// JSON；顶层对象的首项必须是名为 config 的对象才视作有配置。已有文件中保留旧键和值，
// 只递归补入脚本中新出现的键。成功但脚本没有 config 首项时返回 TRUE，hasConfiguration
// 为 FALSE，且不读写配置文件。
extern "C" BOOL WINAPI ExtraDIYList_PrepareJsonConfiguration(
    HMODULE ownerModule,
    const char* jsonScript,
    DWORD jsonScriptByteCount,
    ExtraDIYListJsonConfigurationResult* result);

// 打包 DLL 只登记其需要的原生资源组名；ExtraDIYList 会在主菜单完成首帧绘制后，
// 于游戏主线程调用 LawnApp 的原版资源组加载入口。禁止由 DLL 注入期直接加载。
extern "C" BOOL WINAPI ExtraDIYList_RegisterNativeResourceGroup(const char* groupName);

// 同一运行期内缓存注册 DLL 提供的 config 默认对象，仅供配置页“重置所有配置”恢复初始化值。
// 不是对外 DLL API；配置页关闭后不会持有或修改调用方脚本。
bool GetExtraDIYListInitialConfigurationJson(const char* configurationFile,
                                             std::string* output);

// 取得注册 DLL 原始总 JSON。仅供 Intro 场景在“开始”时解析 IntroMain / Scenes；
// 此内容绝不写入 config，且不参与配置页的读取。
bool GetExtraDIYListIntroJsonScript(const char* configurationFile, std::string* output);

// 取得提供该总 JSON 的 DLL 模块句柄。Intro 的 Image(ID) 通过此绑定定位已显式注册的 RCDATA 图像。
bool GetExtraDIYListConfigurationOwnerModule(const char* configurationFile, HMODULE* output);

// 取得提供该总 JSON 的 DLL 的 ModID。Intro 的 NewGame(关卡名) 用它定位当前 DLL 注册的关卡。
bool GetExtraDIYListConfigurationOwnerModId(const char* configurationFile, std::string* output);

// 从总 JSON 的 LeveL.<name>.Feature 提取关卡注册 Feature。调用方可先传空缓冲查询
// outByteCount，再传入至少 outByteCount + 1 字节的缓冲取得以 \0 结尾的 UTF-8 JSON。
extern "C" BOOL WINAPI ExtraDIYList_ExtractDiyLevelFeature(
    const char* jsonScript, DWORD jsonScriptByteCount, const char* levelName,
    char* buffer, DWORD bufferSize, DWORD* outByteCount);

// 取得关卡基础 Feature 后执行 LeveL.<name>.Init 的 SetFeature 动作。变量数据从当前
// Config / Save 文件和 Data 运行期表读取，返回可直接传给 ResetDIYLeveL 的 JSON。
bool BuildExtraDIYListDiyLevelFeatureForStart(const char* configurationFile,
                                              const char* levelName,
                                              std::string* output);

// IntroMain 与 Save 同属于 .\save\<ModID>\users\Intro.json。它只保存下次进入 Intro
// 的起始 Scenes，不影响当前已经打开的页面。
bool GetExtraDIYListSavedIntroMain(const char* configurationFile, std::string* output);
bool SetExtraDIYListSavedIntroMain(const char* configurationFile, const char* sceneName);

// 读取注册 DLL 总 JSON 中已验证的 Data.<key>。值只在本次运行期保留；未找到或类型不符时返回 false。
bool GetExtraDIYListDataValue(const char* configurationFile, const char* key,
                              ExtraDIYListDataValue* output);

// 只修改本次 Intro 运行期的 Data.<key> 缓存；不会写入 config 或 Save 文件。
bool SetExtraDIYListDataValue(const char* configurationFile, const char* key,
                              const ExtraDIYListDataValue* value);

// 从当前 config 文件读取可参与运行期判断的 int / bool / float 值。Config 是 Scenes
// 条件表达式使用的名称；每次调用都重新解析文件，不使用 Prepare 阶段的值缓存。
bool GetExtraDIYListConfigurationRuntimeValue(const char* configurationFile, const char* key,
                                              ExtraDIYListDataValue* output);

// 写入当前 config 文件中已存在的 int / bool / float 配置项。保留对象型配置的 type、颜色等字段。
bool SetExtraDIYListConfigurationRuntimeValue(const char* configurationFile, const char* key,
                                              const ExtraDIYListDataValue* value);

// 从注册 DLL 当前的 Save.<key> 文件读取值。每次调用都会重新解析
// .\save\<ModID>\users\Intro.json，不使用运行期缓存。
bool ReadExtraDIYListSaveValueFromFile(const char* configurationFile, const char* key,
                                       ExtraDIYListDataValue* output);

// 读取 / 写入注册 DLL 的 Save.<key>。Save 持久化在
// .\save\<ModID>\users\Intro.json。文件只保存值，类型始终由 DLL 原始 Save 定义判断；
// 写入只允许脚本已有的 int / bool / float 键，
// 并按目标键类型自动转换：数值转 bool 时仅 > 0 为 true，int / bool 可转 float。
// GetExtraDIYListSaveValue 为兼容旧调用保留，等同于 ReadExtraDIYListSaveValueFromFile。
bool GetExtraDIYListSaveValue(const char* configurationFile, const char* key,
                              ExtraDIYListDataValue* output);
bool SetExtraDIYListSaveValue(const char* configurationFile, const char* key,
                              const ExtraDIYListDataValue* value);

// 重新读取当前 config 文件，并据此重建对应 Data 运行期缓存。配置页保存与每次 Intro
// 进入都会调用它；不会改写配置文件。
bool RefreshExtraDIYListRuntimeData(const char* configurationFile);

using ExtraDIYListRegisterLevelFn = BOOL (WINAPI*)(const ExtraDIYListLevelDefinition* definition);
using ExtraDIYListPrepareJsonConfigurationFn = BOOL (WINAPI*)(
    HMODULE ownerModule,
    const char* jsonScript,
    DWORD jsonScriptByteCount,
    ExtraDIYListJsonConfigurationResult* result);
using ExtraDIYListRegisterNativeResourceGroupFn = BOOL (WINAPI*)(const char* groupName);
using ExtraDIYListExtractDiyLevelFeatureFn = BOOL (WINAPI*)(
    const char* jsonScript,
    DWORD jsonScriptByteCount,
    const char* levelName,
    char* buffer,
    DWORD bufferSize,
    DWORD* outByteCount);
