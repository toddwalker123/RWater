// ===== UUID（和 ESP32 完全一致）=====
const SERVICE_UUID = 'f0debc9a-7856-1234-1234-56789abcdef0'
const WRITE_CHAR_UUID = 'f0debc9a-7856-1234-1234-56789abcdef1'

Page({
  data: {
    devices: [],
    deviceId: '',
    connected: false
  },

  onLoad() {
    this.initBluetooth()
  },

  onUnload() {
    wx.stopBluetoothDevicesDiscovery()
    wx.closeBluetoothAdapter()
  },

  // 初始化蓝牙
  initBluetooth() {
    wx.openBluetoothAdapter({
      success: () => {
        this.startScan()
      },
      fail: () => {
        wx.showToast({ title: '请打开蓝牙', icon: 'none' })
      }
    })
  },

  // 扫描设备
  startScan() {
    this.setData({ devices: [] })

    wx.startBluetoothDevicesDiscovery({
      allowDuplicatesKey: false,
      success: () => {
        wx.onBluetoothDeviceFound(res => {
          res.devices.forEach(device => {
            // 只显示你的 ESP32
            if (device.name !== 'RWater-BLE') return

            const exists = this.data.devices.find(
              d => d.deviceId === device.deviceId
            )
            if (!exists) {
              this.setData({
                devices: this.data.devices.concat(device)
              })
            }
          })
        })
      }
    })
  },

  // 点击设备连接
  onConnect(e) {
    const deviceId = e.currentTarget.dataset.id
    wx.stopBluetoothDevicesDiscovery()

    wx.createBLEConnection({
      deviceId,
      success: () => {
        this.setData({ deviceId })
        this.findService(deviceId)
      },
      fail: () => {
        wx.showToast({ title: '连接失败', icon: 'none' })
      }
    })
  },

  // 查找服务
  findService(deviceId) {
    wx.getBLEDeviceServices({
      deviceId,
      success: res => {
        const svc = res.services.find(s =>
          s.uuid.toLowerCase() === SERVICE_UUID.toLowerCase()
        )

        if (!svc) {
          wx.showToast({ title: '未找到服务', icon: 'none' })
          return
        }

        this.findWriteChar(deviceId, svc.uuid)
      }
    })
  },

  // 查找写特征
  findWriteChar(deviceId, serviceId) {
    wx.getBLEDeviceCharacteristics({
      deviceId,
      serviceId,
      success: res => {
        const chr = res.characteristics.find(c =>
          c.uuid.toLowerCase() === WRITE_CHAR_UUID.toLowerCase()
        )

        if (!chr) {
          wx.showToast({ title: '未找到写特征', icon: 'none' })
          return
        }

        this.setData({ connected: true })
        wx.showToast({ title: '连接成功' })
      }
    })
  },
  stringToArrayBuffer(str) {
    const buffer = new ArrayBuffer(str.length)
    const view = new Uint8Array(buffer)
    for (let i = 0; i < str.length; i++) {
      view[i] = str.charCodeAt(i)
    }
    return buffer
  },
  
  //发送命令
  sendCommand(cmdStr) {
    const buffer = this.stringToArrayBuffer(cmdStr)

    wx.writeBLECharacteristicValue({
      deviceId: this.data.deviceId,
      serviceId: SERVICE_UUID,
      characteristicId: WRITE_CHAR_UUID,
      value: buffer,
      writeType: 'write',
      success: () => {
        console.log('send command:', cmdStr)
      },
      fail: err => {
        console.error('send failed', err)
      }
    })
  },
  

  onStart() {
    this.sendCommand('water')
  },

  onStop() {
    this.sendCommand('stop')
  }
})
