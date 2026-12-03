#pragma once

#define WIN32_LEAN_AND_MEAN
#include <windows.h>

// 与 PvzBetaHook 跳板的 pushfd / pushad 保存布局一致。
struct PvzBetaHookRegisters {
    DWORD edi;
    DWORD esi;
    DWORD ebp;
    DWORD savedEsp;
    DWORD ebx;
    DWORD edx;
    DWORD ecx;
    DWORD eax;
    DWORD eflags;
};

using PvzBetaHookCallback = void (WINAPI*)(PvzBetaHookRegisters* registers);
using PvzBetaHookAddHookFn = BOOL (WINAPI*)(
    HMODULE callerModule,
    void* hookAddress,
    PvzBetaHookCallback callback);

using PvzBetaGameSceneCallback = void (WINAPI*)();
struct PvzBetaSceneHandle { DWORD structureSize; int sceneId; const char* name; const char* modId; };
using GetGameScenesFn = int (WINAPI*)();
// GameScenes 2 / 3 不能由通用 SetGameScenes 切换，须使用后续专用开局 API。
using SetGameScenesFn = BOOL (WINAPI*)(int sceneId);
// 将预开局请求投递到游戏窗口 WndProc；实际调用 0044F560 前会删除当前自定义场景。
using PreNewGameFn = BOOL (WINAPI*)(BOOL theLookForSavedGame, int theGameMode);
using LawnMessageBoxCallback = void (WINAPI*)();
using LawnMessageBoxFn = BOOL (WINAPI*)(int mode, const char* title, const char* text,
                                        const char* left, const char* right,
                                        LawnMessageBoxCallback leftCallback,
                                        LawnMessageBoxCallback rightCallback);
// DIY 关卡由其注册 DLL 直接登记；路径与存档命名空间由 PvzBetaHook 统一管理。
struct PvzBetaDiyLevelFeature {
    DWORD structureSize;
    const char* jsonUtf8;
    DWORD jsonByteCount;
};
struct PvzBetaDiyLevelHandle { DWORD structureSize; const char* name; const char* modId; };
using NewDIYLeveLFn = const PvzBetaDiyLevelHandle* (WINAPI*)(const char* name, const wchar_t* savePath,
                                     const PvzBetaDiyLevelFeature* feature);
using FindDIYLeveLFn = const PvzBetaDiyLevelHandle* (WINAPI*)(const char* modId, const char* name);
using StartDIYLeveLFn = BOOL (WINAPI*)(const PvzBetaDiyLevelHandle* level, BOOL theLookForSavedGame);
using ResetDIYLeveLFn = BOOL (WINAPI*)(const PvzBetaDiyLevelHandle* level,
                                       const PvzBetaDiyLevelFeature* feature);
using PlayingHookMenuFn = BOOL (WINAPI*)(const PvzBetaSceneHandle* scene);
using DeletePlayingHookMenuFn = void (WINAPI*)();
using WinHookMenuCallback = void (WINAPI*)();
using WinHookMenuFn = BOOL (WINAPI*)(const PvzBetaSceneHandle* scene, WinHookMenuCallback callback);
using DeleteWinHookMenuFn = void (WINAPI*)();
using SetGameScenesByHandleFn = BOOL (WINAPI*)(const PvzBetaSceneHandle* scene);
using NewGameScenesFn = const PvzBetaSceneHandle* (WINAPI*)(
    const char* sceneName,
    PvzBetaGameSceneCallback onDelete,
    PvzBetaGameSceneCallback onEnter);

// PvzBetaHook 0.3.0：当前稳定开放的根控件类型。
enum class GameControlType : DWORD {
    Screen = 1,
    Button = 2,
};

using PvzBetaGameControlDrawCallback = void (WINAPI*)(
    int controlId, void* graphics, void* nativeWidget);
using PvzBetaGameControlUpdateCallback = void (WINAPI*)(
    int controlId, void* nativeWidget);
using PvzBetaGameControlLifecycleCallback = void (WINAPI*)(
    int controlId, void* nativeWidget);
using PvzBetaGameControlButtonCallback = void (WINAPI*)(int controlId, int buttonId);

// 参数由 NewGameControls 复制。Screen 使用背景和 Draw/Update 回调；
// Button 使用三态 DDImage 与点击回调，over/down 留空会复用 normalImage。
struct GameControlDefinition {
    DWORD structureSize;
    GameControlType type;
    int x;
    int y;
    int width;
    int height;
    BOOL visible; // Screen 与 Button 共用；FALSE 时不参与绘制
    BOOL bringToBack;
    BOOL receiveFocus;
    BOOL disabled;
    int buttonId;
    void* backgroundImage;
    int backgroundX;
    int backgroundY;
    void* normalImage;
    void* overImage;
    void* downImage;
    PvzBetaGameControlDrawCallback onDraw;
    PvzBetaGameControlUpdateCallback onUpdate;
    PvzBetaGameControlLifecycleCallback onAttached;
    PvzBetaGameControlLifecycleCallback onDetached;
    PvzBetaGameControlButtonCallback onButtonDepress;
};

using GetGameControlsFn = void* (WINAPI*)(int controlId);
using SetGameControlsFn = BOOL (WINAPI*)(int controlId);
using DeleteGameControlsFn = BOOL (WINAPI*)(int controlId);
using NewGameControlsFn = int (WINAPI*)(const GameControlDefinition* definition);

// 与 PvzBetaHook 0.3.0+ 的字体查询接口保持一致。仅在 Font* 已识别为
// ImageFont 时才可使用 ImageFont 专属能力；不再把未知 Font* 强制缩放。
enum class PvzBetaFontKind : DWORD {
    Unknown = 0,
    ImageFont = 1,
    SysFont = 2,
};

struct PvzBetaFontMetrics {
    DWORD structureSize;
    PvzBetaFontKind kind;
    int ascent;
    int ascentPadding;
    int descent;
    int height;
    int lineSpacingOffset;
    int lineSpacing;
    int textWidth;
};

using GetFontKindFn = PvzBetaFontKind (WINAPI*)(void* font);
using GetFontMetricsFn = BOOL (WINAPI*)(
    void* font,
    const void* sexyString,
    PvzBetaFontMetrics* metrics);
using GetImageFontPointSizeFn = int (WINAPI*)(void* imageFont);
using GetImageFontDefaultPointSizeFn = int (WINAPI*)(void* imageFont);

// JSON 值由 PvzBetaHook 文档持有；释放 document 后所有 value 指针均失效。
struct PvzBetaJsonDocument;
struct PvzBetaJsonValue;

enum class PvzBetaJsonType : DWORD {
    Invalid = 0,
    Null = 1,
    Bool = 2,
    Number = 3,
    String = 4,
    Array = 5,
    Object = 6,
};

struct PvzBetaJsonParseError {
    DWORD structureSize;
    DWORD errorOffset;
    char message[128];
};

using PvzBetaJsonParseUtf8Fn = PvzBetaJsonDocument* (WINAPI*)(
    const char* utf8, DWORD byteCount, PvzBetaJsonParseError* error);
using PvzBetaJsonParseFileWFn = PvzBetaJsonDocument* (WINAPI*)(
    const wchar_t* filePath, PvzBetaJsonParseError* error);
using PvzBetaJsonFreeDocumentFn = void (WINAPI*)(PvzBetaJsonDocument* document);

enum class PvzBetaTextInputMode : DWORD {
    Integer = 1,
    Float = 2,
    String = 3,
};

enum PvzBetaTextInputFlags : DWORD {
    PvzBetaTextInputBackspace = 0x01,
    PvzBetaTextInputConfirm = 0x02,
    PvzBetaTextInputCancel = 0x04,
    PvzBetaTextInputMoveLeft = 0x08,
    PvzBetaTextInputMoveRight = 0x10,
    PvzBetaTextInputMoveHome = 0x20,
    PvzBetaTextInputMoveEnd = 0x40,
    PvzBetaTextInputDelete = 0x80,
};

struct PvzBetaTextInputEvent {
    DWORD structureSize;
    DWORD flags;
    DWORD utf8ByteCount;
    char utf8[512];
};

using PvzBetaTextInputBeginFn = BOOL (WINAPI*)(PvzBetaTextInputMode mode);
using PvzBetaTextInputPollFn = BOOL (WINAPI*)(PvzBetaTextInputEvent* event);
using PvzBetaTextInputEndFn = void (WINAPI*)();
