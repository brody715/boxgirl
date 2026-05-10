
RYGAME_DIR ?= /Users/brody/work/repos/rygame
AI_TEXTURE_DIR ?= ai-assets/v3/textures
PUBLIC_TEXTURE_DIR ?= public/assets/v3/textures
SPRITES_DIR := $(AI_TEXTURE_DIR)/raw/transformed/sprites
ATLAS_DIR := $(PUBLIC_TEXTURE_DIR)/atlas
ATLAS_SCALE ?= 0.5
ATLAS_KERNEL ?= nearest

.PHONY: help gen-atlas gen-atlas-characters gen-atlas-ground gen-atlas-items gen-atlas-slimes gen-atlas-ui gen-atlas-weapons

help:
	@echo "Targets:"
	@echo "  gen-atlas             Generate all texture atlases"
	@echo "  gen-atlas-characters  Generate character atlases"
	@echo "  gen-atlas-ground      Generate ground atlases"
	@echo "  gen-atlas-items       Generate item atlases"
	@echo "  gen-atlas-slimes      Generate slime atlases"
	@echo "  gen-atlas-ui          Generate UI atlas"
	@echo "  gen-atlas-weapons     Generate weapon atlases"
	@echo ""
	@echo "  android-release       Build and sign Android release APK"
	@echo "  android-sign          Sign an existing unsigned APK"
	@echo "  android-verify        Verify APK signature"
	@echo "  clean-gradle          Clean Gradle caches"
	@echo "  clean-android         Clean all Android build artifacts"

gen-atlas: gen-atlas-characters gen-atlas-ground gen-atlas-items gen-atlas-slimes gen-atlas-ui gen-atlas-weapons

gen-atlas-characters:
	@for dir in $(SPRITES_DIR)/characters/*; do \
		[ -d "$$dir" ] || continue; \
		echo "Generating atlas/characters/$$(basename "$$dir")"; \
		(cd "$(RYGAME_DIR)" && pnpm rygame-image atlas -i "$(CURDIR)/$$dir" -o "$(CURDIR)/$(ATLAS_DIR)/characters"); \
	done

gen-atlas-ground:
	@for dir in $(SPRITES_DIR)/ground/*; do \
		[ -d "$$dir" ] || continue; \
		echo "Generating atlas/ground/$$(basename "$$dir")"; \
		(cd "$(RYGAME_DIR)" && pnpm rygame-image atlas -i "$(CURDIR)/$$dir" -o "$(CURDIR)/$(ATLAS_DIR)/ground" --scale "$(ATLAS_SCALE)" --resize-kernel "$(ATLAS_KERNEL)"); \
	done

gen-atlas-items:
	@for dir in $(SPRITES_DIR)/items/*; do \
		[ -d "$$dir" ] || continue; \
		echo "Generating atlas/items/$$(basename "$$dir")"; \
		(cd "$(RYGAME_DIR)" && pnpm rygame-image atlas -i "$(CURDIR)/$$dir" -o "$(CURDIR)/$(ATLAS_DIR)/items" --scale "$(ATLAS_SCALE)" --resize-kernel "$(ATLAS_KERNEL)"); \
	done

gen-atlas-slimes:
	@for dir in $(SPRITES_DIR)/slimes/*; do \
		[ -d "$$dir" ] || continue; \
		echo "Generating atlas/slimes/$$(basename "$$dir")"; \
		(cd "$(RYGAME_DIR)" && pnpm rygame-image atlas -i "$(CURDIR)/$$dir" -o "$(CURDIR)/$(ATLAS_DIR)/slimes" --scale "$(ATLAS_SCALE)" --resize-kernel "$(ATLAS_KERNEL)"); \
	done

gen-atlas-ui:
	@if [ -d "$(SPRITES_DIR)/ui" ]; then \
		echo "Generating atlas/ui/ui"; \
		(cd "$(RYGAME_DIR)" && pnpm rygame-image atlas -i "$(CURDIR)/$(SPRITES_DIR)/ui" -o "$(CURDIR)/$(ATLAS_DIR)/ui" --scale "$(ATLAS_SCALE)" --resize-kernel "$(ATLAS_KERNEL)"); \
	fi

gen-atlas-weapons:
	@for dir in $(SPRITES_DIR)/weapons/*; do \
		[ -d "$$dir" ] || continue; \
		echo "Generating atlas/weapons/$$(basename "$$dir")"; \
		(cd "$(RYGAME_DIR)" && pnpm rygame-image atlas -i "$(CURDIR)/$$dir" -o "$(CURDIR)/$(ATLAS_DIR)/weapons" --scale "$(ATLAS_SCALE)" --resize-kernel "$(ATLAS_KERNEL)"); \
	done

# ── Android Build ──────────────────────────────────────────────

JAVA_HOME := /Applications/Android Studio.app/Contents/jbr/Contents/Home
ANDROID_HOME := $(HOME)/Library/Android/sdk
BUILD_TOOLS := $(ANDROID_HOME)/build-tools/35.0.0
KEYSTORE := src-tauri/boxgirl.keystore
KEY_ALIAS := boxgirl
KS_PASS := boxgirl123
KEY_PASS := boxgirl123

GRADLE_DIR := src-tauri/gen/android
GRADLEW := $(GRADLE_DIR)/gradlew
UNSIGNED_APK := $(GRADLE_DIR)/app/build/outputs/apk/universal/release/app-universal-release-unsigned.apk
SIGNED_APK := src-tauri/target/release/Boxgirl-0.0.1.apk

export JAVA_HOME
export ANDROID_HOME

.PHONY: android-release android-sign android-verify clean-gradle clean-android

# Build and sign Android release APK
android-release:
	$(GRADLEW) --stop 2>/dev/null || true; \
	pnpm tauri android build --target aarch64
	$(MAKE) android-sign

# Sign already-built unsigned APK
android-sign:
	@test -f "$(UNSIGNED_APK)" || { echo "Error: unsigned APK not found at $(UNSIGNED_APK)"; exit 1; }
	$(BUILD_TOOLS)/apksigner sign \
		--ks $(KEYSTORE) \
		--ks-key-alias $(KEY_ALIAS) \
		--ks-pass pass:$(KS_PASS) \
		--key-pass pass:$(KEY_PASS) \
		--out $(SIGNED_APK) \
		$(UNSIGNED_APK)
	@echo "Signed APK: $(SIGNED_APK)"
	@ls -lh $(SIGNED_APK)

# Verify APK signature
android-verify:
	$(BUILD_TOOLS)/apksigner verify --verbose $(SIGNED_APK)

# Clean Gradle daemons and build cache
clean-gradle:
	$(GRADLEW) --stop 2>/dev/null || true
	rm -rf $(GRADLE_DIR)/.gradle $(GRADLE_DIR)/app/build $(GRADLE_DIR)/buildSrc/.gradle $(GRADLE_DIR)/buildSrc/build

# Clean all Android build artifacts
clean-android: clean-gradle
	rm -rf src-tauri/target
	rm -f $(SIGNED_APK)

pnpm-build:
	pnpm build

upload-r2: pnpm-build
	cd dist && mc mirror --remove --overwrite . r2/pages-game/boxgirl/