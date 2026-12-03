#pragma once

#include <windows.h>

// 资源提供者回调：调用方自行持有、解码与缓存资源；ExtraDIYList 只在 Image(ID)
// 绘制时调用它来取得 DDImage*，绝不复制 PNG 数据或接管图像所有权。
using ExtraDIYListSceneImageProviderFn = void* (WINAPI*)(WORD resourceId);

// 将 ownerModule 的场景图像提供者显式登记给 ExtraDIYList。未登记的 DLL 在脚本中使用
// Image(ID) 时不会绘制，避免 ExtraDIYList 隐式读取其他 DLL 的任意资源。
extern "C" BOOL WINAPI ExtraDIYList_RegisterSceneImageProvider(
    HMODULE ownerModule, ExtraDIYListSceneImageProviderFn provider);

// Intro 内部按当前配置脚本所属 DLL 和 Image(ID) 调用已登记提供者，得到其 DDImage*。
// 提供者在游戏主线程绘制路径内自行处理懒加载；失败时返回 nullptr。
void* GetExtraDIYListSceneImage(const char* configurationFile, WORD resourceId);

using ExtraDIYListRegisterSceneImageProviderFn = BOOL (WINAPI*)(
    HMODULE ownerModule, ExtraDIYListSceneImageProviderFn provider);
