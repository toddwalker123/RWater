# RWater 智能浇水示例

一个基于 **ESP32-S3** 与 **微信小程序 / 多端小程序** 的简易智能浇水系统：

- ESP32 作为蓝牙外设，对外广播名为 `RWater-BLE` 的 BLE 设备，接收指令 `water` / `stop` 控制水泵与指示灯；
- 小程序端扫描并连接 `RWater-BLE`，通过蓝牙写特征的方式发送浇水 / 停止命令。

---

## 仓库结构

```text
RWater/
├── RWaterAPP/      # 小程序前端（微信小程序 + 多端小程序配置）
└── RWaterESP32/    # ESP32 固件（ESP-IDF 工程）
```

### `RWaterAPP`

- 微信小程序 / 多端小程序前端代码，主要目录：
  - `miniprogram/`：微信小程序源码（TypeScript + WXML + WXSS）；
    - `pages/index/`：主页，负责蓝牙扫描、连接和 "开始"/"停止" 控制；
    - `pages/contact/`：联系页面（模板示例，展示二维码等）；
    - `pages/cases/`：案例展示页面（模板示例）；
  - `project.config.json`：微信小程序工程配置；
  - `project.miniapp.json`：多端小程序配置（`mini-android` / `mini-ios` 等）；
  - `i18n/`：多语言相关配置；
  - `com.tencent.weauth-0.0.1.apk`：多端小程序框架示例 APK（用于在 Android 宿主环境中运行小程序）。

### `RWaterESP32`

- 基于 ESP-IDF 的固件工程：
  - `main/RWater_main.c`：主应用，使用 NimBLE 协议栈实现 BLE GATT 服务，接收命令控制 GPIO；
  - `sdkconfig*`：ESP-IDF 配置文件；
  - `build/`：构建输出。当前构建产物中包含 `project_elf_src_esp32s3.c`，表明工程以 **ESP32-S3** 为目标芯片构建。

---

## 开发环境

### ESP32 固件（`RWaterESP32`）

- **开发框架**：ESP-IDF（建议使用 v5.x 及以上版本）。
- **目标芯片**：ESP32-S3 系列开发板（如 ESP32-S3-DevKitC 系列），其他芯片可根据需要重新配置 `idf.py set-target` 并适配。

**基本构建/烧录流程（示例）：**

```bash
# 进入工程目录
cd RWaterESP32

# （如有需要）设置目标芯片
idf.py set-target esp32s3

# 编译
idf.py build

# 连接开发板后，烧录并串口监视
idf.py flash monitor
```

> 具体 ESP-IDF 安装与环境配置请参考官方 "Getting Started" 文档。

### 小程序前端（`RWaterAPP`）

- **技术栈**：
  - 微信小程序（TypeScript + WXML + WXSS）；
  - 使用微信提供的 BLE API（`wx.openBluetoothAdapter`、`wx.startBluetoothDevicesDiscovery`、`wx.createBLEConnection`、`wx.writeBLECharacteristicValue` 等）；
- **主要开发工具**：
  - 微信开发者工具（导入为小程序项目）；
  - 可选：Node.js（仅用于类型提示和构建相关工具，本项目 `package.json` 中几乎无业务依赖）。
- **多端支持**：
  - `project.miniapp.json` 中配置了 `mini-android`、`mini-ios` 等信息，表明该项目可通过对应小程序宿主 SDK 运行在 Android / iOS 上；具体集成方式视实际宿主工程而定。

**在微信开发者工具中运行：**

1. 打开 **微信开发者工具**；
2. 选择「导入项目」，项目目录指向 `RWaterAPP`；
3. 根据需要修改或使用现有 `appid`（配置在 `project.config.json` 中的 `appid` 字段）；
4. 选择「小程序」/「多端小程序」工程类型；
5. 使用「真机调试」运行（蓝牙相关 API 在部分模拟器中不可用）；
6. 确保在手机系统设置中已打开 **蓝牙** 和（如需要）**位置信息** 权限。

---

## ESP32 硬件与连接方式

### 使用到的主要电子器件

- ESP32-S3 开发板（带 USB 转串口，方便烧录与调试）；
- LED 指示灯 + 限流电阻（可使用板载 GPIO2 LED，若开发板已集成则无需额外焊接）；
- 直流水泵（如 5V/12V 小水泵，用于模拟浇水）；
- 水泵驱动器件：
  - 建议使用 **MOSFET 模块** 或 **继电器模块**（电机类负载不宜直接由 GPIO 驱动）；
- 供电：
  - ESP32 通过 USB 或 5V 供电；
  - 水泵使用独立电源（如 5V / 12V 电源），并与 ESP32 共享地线；
- 保护元件（若直接驱动电机/继电器线圈）：
  - 续流二极管（反向并联在负载两端）。

### 引脚定义（来自 `RWater_main.c`）

```c
#define LED_GPIO   GPIO_NUM_2
#define PUMP_GPIO  GPIO_NUM_4
```

- `GPIO2`：LED 指示灯（高电平点亮）。
- `GPIO4`：水泵控制信号（高电平启动水泵）。

### 推荐接线示例

> 下述为推荐接线方式，请根据实际模块规格与电气安全要求做适当调整。

1. **LED 指示灯**（如需外接）：
   - `GPIO2` 通过限流电阻（例如 330Ω ~ 1kΩ）连接到 LED 正极；
   - LED 负极连接到 GND；
   - 程序中置 `GPIO2 = 1` 时 LED 亮，`0` 时灭。

2. **使用继电器模块控制水泵**（常见方式）：
   - 选择带光耦隔离的低电平/高电平触发继电器模块；
   - 模块 `IN` 引脚接 ESP32 的 `GPIO4`；
   - 模块 `VCC` 接 5V 电源正极，`GND` 接 ESP32 GND（必须共地）；
   - 水泵正极接外部电源正极（如 5V/12V），水泵负极串联到继电器的常开触点，继电器公共端接电源地或相应回路；
   - 当 `GPIO4 = 1` 时，继电器吸合，水泵通电运行；
   - 当 `GPIO4 = 0` 时，继电器释放，水泵断电停止。

3. **使用 MOSFET 模块控制水泵**（另一种方案）：
   - ESP32 `GPIO4` 通过电阻（例如 1kΩ）接 MOSFET 栅极；
   - MOSFET 源极接 GND，漏极串联在水泵与电源之间；
   - 在水泵两端并联反向二极管（防止反向感应电压损坏器件）；
   - ESP32 与水泵电源需共地（GND 相连）。

---

## 固件工作原理（`RWaterESP32`）

核心逻辑位于 `main/RWater_main.c`：

1. 初始化 `GPIO2` 和 `GPIO4` 为输出，并默认关闭水泵：
   - `GPIO4 = 0`（水泵关闭）；
   - LED 初始熄灭。
2. 创建一个 `led_task`：
   - 当水泵开启时，LED 按 300ms 周期闪烁，用于提示正在浇水；
   - 当水泵关闭时，LED 熄灭或保持不闪烁状态。
3. 初始化 NVS 和 NimBLE 协议栈，注册自定义 GATT 服务：
   - 自定义 **服务 UUID** 与 **写特征 UUID**（与小程序中保持一致）；
   - 写回调 `rwater_cmd_write_cb` 解析收到的字符串：
     - 收到 `"water"` → 调用 `control_set_water(true)`：启动水泵、LED 闪烁；
     - 收到 `"stop"` → 调用 `control_set_water(false)`：停止水泵、LED 熄灭；
4. 设置 GAP 参数并启动广播：
   - 设备名为 **`RWater-BLE`**，小程序端只会显示并连接该名称的设备；
5. 连接/断开事件处理：
   - 连接成功时输出日志；
   - 连接失败或断开后自动重新进入广播状态，保持可连接。

---

## RWaterAPP 使用说明

### 首页功能概览（`miniprogram/pages/index/`）

首页由以下几部分组成：

- **连接状态显示**：顶部显示 `已连接` / `未连接`；
- **控制按钮**：
  - 「开始」按钮 → 发送 `"water"` 命令；
  - 「停止」按钮 → 发送 `"stop"` 命令；
  - 在未连接设备前，按钮处于禁用状态；
- **设备列表**：
  - 自动扫描周围蓝牙设备，只显示名称为 `RWater-BLE` 的设备；
  - 点击列表项发起连接。

### 与 ESP32 联动步骤

1. **烧录并上电 ESP32**：
   - 使用 ESP-IDF 将 `RWaterESP32` 工程编译并烧录到 ESP32-S3 开发板；
   - 打开串口监视，确认日志中有类似 `Init BLE server` 等信息。

2. **确认蓝牙广播**：
   - 在手机系统蓝牙设备列表中可看到名称为 `RWater-BLE` 的设备（无需手动配对，只需确认能被发现）。

3. **在微信中打开小程序**：
   - 使用微信开发者工具「真机调试」或发布到测试号后，用手机微信打开该小程序；
   - 首次使用时允许微信使用蓝牙、位置信息等权限。

4. **扫描并连接设备**：
   - 小程序首页加载时会调用 `initBluetooth()`：
     - 打开蓝牙适配器 → 开始扫描；
     - 过滤出名称为 `RWater-BLE` 的设备，列表中显示；
   - 点击列表中的设备项发起连接；
   - 连接成功后：
     - 顶部状态变为 `已连接`；
     - 「开始」「停止」按钮变为可点击；

5. **远程控制浇水**：
   - 点击「开始」按钮：
     - 小程序调用 `sendCommand('water')`，通过 `wx.writeBLECharacteristicValue` 向 ESP32 写入字符串 `"water"`；
     - ESP32 打开水泵（`GPIO4 = 1`），LED 闪烁表示正在浇水；
   - 点击「停止」按钮：
     - 小程序发送字符串 `"stop"`；
     - ESP32 关闭水泵（`GPIO4 = 0`），LED 熄灭。

6. **退出小程序/断开连接**：
   - 页面卸载时（`onUnload`）：
     - 会调用 `wx.stopBluetoothDevicesDiscovery()` 停止扫描；
     - 并关闭蓝牙适配器 `wx.closeBluetoothAdapter()`。

### 常见问题与提示

- 若首页提示「请打开蓝牙」：
  - 确认手机系统蓝牙已开启；
  - 在微信中允许小程序使用蓝牙权限。
- 若扫描不到 `RWater-BLE`：
  - 确认 ESP32 已正常上电且程序运行；
  - 确认未被其他手机/应用长时间连接占用；
  - 重启 ESP32 或重新进入小程序尝试。
- 若连接失败：
  - 查看 ESP32 串口日志（如有错误输出）；
  - 确认蓝牙距离和环境干扰情况；
  - 在微信开发者工具中打开调试面板查看错误码。

---

## 目录补充说明

- `RWaterAPP/`
  - `miniprogram/app.json`：全局页面与窗口配置；
  - `miniprogram/pages/index/`：核心业务页面（蓝牙连接与控制）；
  - `miniprogram/pages/contact/`、`miniprogram/pages/cases/`、`miniprogram/pages/logs/`：模板/辅助页面；
  - `typings/`：小程序 TypeScript 类型声明；
  - `tsconfig.json`：TypeScript 编译配置。

- `RWaterESP32/`
  - `main/RWater_main.c`：水泵控制与 BLE 逻辑；
  - `CMakeLists.txt`：ESP-IDF 工程构建配置；
  - `sdkconfig`：工程配置（串口波特率、日志等级、BLE 模块等）。

---

> 本项目主要用于学习和演示 ESP32 + BLE + 小程序 的整体联动流程，实际用于生产环境时，请根据负载电流、供电能力和安全规范，对电路与代码进行完善和加固。
