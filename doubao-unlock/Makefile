ARCHS = arm64 arm64e
TARGET = iphone:clang:latest:14.0
INSTALL_TARGET_PROCESSES = Doubao

include $(THEOS)/makefiles/common.mk

TWEAK_NAME = doubao_unlock
doubao_unlock_FILES = doubao_unlock.m
doubao_unlock_CFLAGS = -fobjc-arc

include $(THEOS_MAKE_PATH)/tweak.mk
