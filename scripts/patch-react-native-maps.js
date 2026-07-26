const fs = require("fs");
const path = require("path");

const podspecPath = path.join(__dirname, "..", "node_modules", "react-native-maps", "react-native-maps.podspec");
const mapViewNativeComponentPath = path.join(__dirname, "..", "node_modules", "react-native-maps", "src", "MapViewNativeComponent.ts");
const mapMarkerNativeComponentPath = path.join(__dirname, "..", "node_modules", "react-native-maps", "src", "MapMarkerNativeComponent.ts");
const specsDir = path.join(__dirname, "..", "node_modules", "react-native-maps", "src", "specs");
const nativeAirMapsModulePath = path.join(specsDir, "NativeAirMapsModule.ts");

if (!fs.existsSync(podspecPath)) {
  console.log("react-native-maps podspec not found, skipping patch.");
  process.exit(0);
}

let source = fs.readFileSync(podspecPath, "utf8");
let changed = false;

if (!source.includes("new_arch_enabled = ENV['RCT_NEW_ARCH_ENABLED'] == '1'")) {
  source = source.replace(
    "package = JSON.parse(File.read(File.join(__dir__, 'package.json')))\n",
    "package = JSON.parse(File.read(File.join(__dir__, 'package.json')))\nnew_arch_enabled = ENV['RCT_NEW_ARCH_ENABLED'] == '1'\n"
  );

  source = source.replace(
    /  # Generated code subspec[\s\S]*?  # Main maps component/m,
    `  if new_arch_enabled
    # Generated code subspec
    s.subspec 'Generated' do |ss|
      ss.source_files = "ios/generated/**/*.{h,m,mm,cpp,swift}"
      ss.exclude_files = [
        "ios/generated/RCTModuleProviders.h",
        "ios/generated/RCTModuleProviders.mm",
        "ios/generated/RCTUnstableModulesRequiringMainQueueSetupProvider.h",
        "ios/generated/RCTUnstableModulesRequiringMainQueueSetupProvider.mm",
        "ios/generated/RCTAppDependencyProvider.h",
        "ios/generated/RCTAppDependencyProvider.mm",
        "ios/generated/RCTThirdPartyComponentsProvider.h",
        "ios/generated/RCTThirdPartyComponentsProvider.mm",
        "ios/generated/RCTModulesConformingToProtocolsProvider.h",
        "ios/generated/RCTModulesConformingToProtocolsProvider.mm",
      ]
      ss.public_header_files = "ios/generated/**/*.h"
      ss.compiler_flags = folly_compiler_flags
      install_modules_dependencies(ss)
    end
  end

  # Main maps component`
  );

  source = source.replace(
    /  s\.subspec 'Maps' do \|ss\|\n    ss\.source_files = "ios\/AirMaps\/\*\*\/\*\.\{h,m,mm,swift\}"/,
    `  s.subspec 'Maps' do |ss|
    ss.source_files = "ios/AirMaps/**/*.{h,m,mm,swift}"
    unless new_arch_enabled
      ss.exclude_files = [
        "ios/AirMaps/RNMapsAirModule.h",
        "ios/AirMaps/RNMapsAirModule.mm",
        "ios/AirMaps/RNMapsMapView.h",
        "ios/AirMaps/RNMapsMapView.mm",
        "ios/AirMaps/RNMapsMapViewManager.mm",
        "ios/AirMaps/RNMapsMarkerView.h",
        "ios/AirMaps/RNMapsMarkerView.mm",
        "ios/AirMaps/RNMapsMarkerViewManager.mm",
        "ios/AirMaps/FabricPlaceholders/**/*.{h,m,mm,swift}"
      ]
    end`
  );

  source = source.replace(
    "    ss.dependency 'react-native-maps/Generated'\n",
    "    ss.dependency 'react-native-maps/Generated' if new_arch_enabled\n"
  );

  fs.writeFileSync(podspecPath, source);
  changed = true;
}

for (const filePath of [mapViewNativeComponentPath, mapMarkerNativeComponentPath]) {
  if (!fs.existsSync(filePath)) {
    continue;
  }

  const fileSource = fs.readFileSync(filePath, "utf8");
  const patched = fileSource.replace(
    "import {codegenNativeCommands} from 'react-native';",
    "import codegenNativeCommands from 'react-native/Libraries/Utilities/codegenNativeCommands';"
  );

  if (patched !== fileSource) {
    fs.writeFileSync(filePath, patched);
    changed = true;
  }
}

if (fs.existsSync(specsDir)) {
  for (const entry of fs.readdirSync(specsDir)) {
    if (!entry.endsWith(".ts")) {
      continue;
    }

    const filePath = path.join(specsDir, entry);
    const fileSource = fs.readFileSync(filePath, "utf8");
    let patched = fileSource.replace(
      "import {codegenNativeComponent, codegenNativeCommands} from 'react-native';",
      "import codegenNativeComponent from 'react-native/Libraries/Utilities/codegenNativeComponent';\nimport codegenNativeCommands from 'react-native/Libraries/Utilities/codegenNativeCommands';"
    );
    patched = patched.replace(
      "import {codegenNativeComponent} from 'react-native';",
      "import codegenNativeComponent from 'react-native/Libraries/Utilities/codegenNativeComponent';"
    );

    if (patched !== fileSource) {
      fs.writeFileSync(filePath, patched);
      changed = true;
    }
  }
}

if (fs.existsSync(nativeAirMapsModulePath)) {
  const fileSource = fs.readFileSync(nativeAirMapsModulePath, "utf8");
  const patched = fileSource.replace(
    "export default TurboModuleRegistry.getEnforcing<Spec>('RNMapsAirModule');",
    "export default TurboModuleRegistry.get<Spec>('RNMapsAirModule');"
  );

  if (patched !== fileSource) {
    fs.writeFileSync(nativeAirMapsModulePath, patched);
    changed = true;
  }
}

console.log(changed ? "Patched react-native-maps for Expo 52 / React Native 0.76 compatibility." : "react-native-maps already patched.");
