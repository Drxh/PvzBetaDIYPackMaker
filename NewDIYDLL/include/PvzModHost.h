#pragma once

#include <cstring>
#include <windows.h>

// 由 PvZExeManager 的 .pvzup 载荷在启动时创建的运行时宿主接口。
// 接口记录位于 VirtualAlloc 私有内存；.pvzup 节内只保留其固定指针锚点，
// 因此不会向主 EXE 写入导出表，也不依赖 DLL 文件名。
using PvzModFindLoadedModuleFn = HMODULE(WINAPI*)(const char* modId);

namespace pvzmod_host_detail {

constexpr DWORD kRuntimeHostAnchorOffset = 0x1F00;
constexpr DWORD kHostMagic0 = 0x485A5650; // "PVZH"
constexpr DWORD kHostMagic1 = 0x3154534F; // "OST1"
constexpr DWORD kHostAbiVersion = 1;

#pragma pack(push, 1)
struct RuntimeHostRecord {
    DWORD magic0;
    DWORD magic1;
    DWORD abiVersion;
    PvzModFindLoadedModuleFn findLoadedModule;
};
#pragma pack(pop)

static_assert(sizeof(RuntimeHostRecord) == 16,
              "PvZ runtime Host ABI must remain a 16-byte x86 record");

inline const RuntimeHostRecord* findRuntimeHostRecord(HMODULE gameModule) {
    if (gameModule == nullptr) return nullptr;

    const auto base = reinterpret_cast<const BYTE*>(gameModule);
    const auto dos = reinterpret_cast<const IMAGE_DOS_HEADER*>(base);
    if (dos->e_magic != IMAGE_DOS_SIGNATURE || dos->e_lfanew <= 0) return nullptr;
    const auto nt = reinterpret_cast<const IMAGE_NT_HEADERS32*>(base + dos->e_lfanew);
    if (nt->Signature != IMAGE_NT_SIGNATURE ||
        nt->OptionalHeader.Magic != IMAGE_NT_OPTIONAL_HDR32_MAGIC) {
        return nullptr;
    }
    const auto sections = IMAGE_FIRST_SECTION(nt);
    for (WORD index = 0; index < nt->FileHeader.NumberOfSections; ++index) {
        if (std::memcmp(sections[index].Name, ".pvzup", 6) != 0) continue;

        DWORD sectionSpan = sections[index].Misc.VirtualSize;
        if (sectionSpan < sections[index].SizeOfRawData) {
            sectionSpan = sections[index].SizeOfRawData;
        }
        if (sectionSpan < kRuntimeHostAnchorOffset + sizeof(RuntimeHostRecord*)) {
            return nullptr;
        }

        const auto anchor = reinterpret_cast<const RuntimeHostRecord* const*>(
            base + sections[index].VirtualAddress + kRuntimeHostAnchorOffset);
        const RuntimeHostRecord* host = *anchor;
        if (host == nullptr || host->magic0 != kHostMagic0 ||
            host->magic1 != kHostMagic1 || host->abiVersion != kHostAbiVersion) {
            return nullptr;
        }
        return host;
    }
    return nullptr;
}

} // namespace pvzmod_host_detail

inline HMODULE PvzModFindLoadedModule(const char* modId) {
    if (modId == nullptr || *modId == '\0') {
        return nullptr;
    }

    const HMODULE gameModule = GetModuleHandleA(nullptr);
    if (gameModule == nullptr) {
        return nullptr;
    }

    const auto* host = pvzmod_host_detail::findRuntimeHostRecord(gameModule);
    return host != nullptr && host->findLoadedModule != nullptr
        ? host->findLoadedModule(modId)
        : nullptr;
}
