#import <Foundation/Foundation.h>
#import <mach/mach.h>
#import <mach-o/dyld.h>
#include <string.h>
#include <libkern/OSCacheControl.h>

typedef struct { uint64_t va; uint32_t orig; uint32_t imm; const char *tag; } NKP;

/* 奶块 arm64 (0x100000000 slide base)
 * 全部是「世界是否允许飞行」的配置判断 (world.getBool("fly") / "client_fly") 后的分支。
 * 统一 NOP 掉分支，强制走「允许飞」路径 → 双跳起飞，不需要坐骑/骑术。 */
static const NKP kP[] = {
  { 0x10067f32cull, 0x36000060, 0xd503201f, "flyA" }, /* tbz x0,#0 -> nop ; w20=1 */
  { 0x100680058ull, 0x36000228, 0xd503201f, "flyB" }, /* tbz x8,#0 -> nop */
  { 0x1006a49c0ull, 0x36000060, 0xd503201f, "flyC" }, /* tbz x0,#0 -> nop ; w22=0(可飞) */
  { 0x1007374d4ull, 0x36000060, 0xd503201f, "flyD" }, /* tbz x0,#0 -> nop ; w23=1 */
  { 0x1007390b4ull, 0x36000060, 0xd503201f, "flyE" }, /* tbz x0,#0 -> nop ; w20=1 */
  { 0x1007f6354ull, 0x340000f4, 0xd503201f, "flyF" }, /* cbz w20   -> nop ; 走 setFly 路径 */
};

static uintptr_t gBase = 0;
static int gOk = 0;

static BOOL nk_read(uintptr_t p, uint32_t *out) {
  kern_return_t kr = vm_protect(mach_task_self(), p & ~(uintptr_t)0x3fff, 0x4000, false,
                                VM_PROT_READ | VM_PROT_WRITE | VM_PROT_COPY);
  if (kr != KERN_SUCCESS) return NO;
  *out = *(volatile uint32_t *)p;
  return YES;
}

static BOOL nk_write(uintptr_t p, uint32_t want) {
  kern_return_t kr = vm_protect(mach_task_self(), p & ~(uintptr_t)0x3fff, 0x4000, false,
                                VM_PROT_READ | VM_PROT_WRITE | VM_PROT_COPY);
  if (kr != KERN_SUCCESS) return NO;
  *(volatile uint32_t *)p = want;
  sys_icache_invalidate((void *)p, 4);
  vm_protect(mach_task_self(), p & ~(uintptr_t)0x3fff, 0x4000, false,
             VM_PROT_READ | VM_PROT_EXECUTE);
  return YES;
}

/* 只在原指令字节完全匹配时才打补丁；任何一处不符就跳过，绝不盲改。 */
static void nk_apply(void) {
  if (gOk) return;
  uintptr_t hdr = (uintptr_t)_dyld_get_image_header(0);
  if (!hdr) return;
  gBase = hdr;
  int done = 0;
  for (unsigned i = 0; i < sizeof(kP) / sizeof(kP[0]); i++) {
    uintptr_t p = gBase + (kP[i].va - 0x100000000ull);
    uint32_t cur = 0;
    if (!nk_read(p, &cur)) continue;
    if (cur != kP[i].orig) continue;
    if (nk_write(p, kP[i].imm)) done++;
  }
  gOk = 1;
}

__attribute__((constructor)) static void nk_init(void) {
  /* 进程完全起来之后再改，避免启动阶段碰到未映射的页 */
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 2ull * NSEC_PER_SEC),
                 dispatch_get_main_queue(), ^{ nk_apply(); });
}
