# CanSat Project

A complete CanSat (Can Satellite) project featuring an ESP32-based satellite with environmental sensors and a ground-based base station for data collection and monitoring.

## Project Overview

This CanSat project includes:
- **ESP32-based CanSat** with BMP280 (pressure/temperature) and DHT22 (temperature/humidity) sensors
- **MQTT communication** for wireless data transmission
- **Base station** for data collection, logging, and monitoring
- **Real-time telemetry** with sensor data and system status

## Hardware Components

### CanSat Hardware
- ESP32 Development Board
- BMP280 Pressure/Temperature Sensor
- DHT22 Temperature/Humidity Sensor
- Power supply (battery pack)
- Optional: GPS module, accelerometer, camera

### Wiring Diagram

```
ESP32 Connections:
├── BMP280
│   ├── VCC → 3.3V
│   ├── GND → GND
│   ├── SDA → GPIO 21
│   └── SCL → GPIO 22
└── DHT22
    ├── VCC → 3.3V
    ├── GND → GND
    └── DATA → GPIO 4
```

## Software Architecture

### CanSat Firmware (ESP32)
- **Platform**: PlatformIO with Arduino framework
- **Communication**: WiFi + MQTT
- **Sensors**: BMP280, DHT22
- **Data Format**: JSON telemetry packets
- **Features**: 
  - Automatic WiFi reconnection
  - MQTT broker connection with auto-reconnect
  - Configurable telemetry interval
  - Remote command support
  - Error handling and sensor validation

### Base Station
- **Platform**: Python 3.x
- **Communication**: MQTT subscriber
- **Features**:
  - Real-time data logging
  - JSON data storage
  - Web dashboard (planned)
  - Data visualization (planned)
  - Alert system (planned)

## Quick Start

### 1. CanSat Setup

1. **Install PlatformIO** in VS Code or use PlatformIO CLI
2. **Configure WiFi and MQTT settings** in `src/main.cpp`:
   ```cpp
   const char* ssid = "YOUR_WIFI_SSID";
   const char* password = "YOUR_WIFI_PASSWORD";
   const char* mqtt_server = "YOUR_MQTT_BROKER_IP";
   ```
3. **Connect sensors** according to the wiring diagram
4. **Upload firmware**:
   ```bash
   pio run --target upload
   ```
5. **Monitor serial output**:
   ```bash
   pio device monitor
   ```

### 2. Base Station Setup

1. **Install Python dependencies**:
   ```bash
   cd base_station
   pip install -r requirements.txt
   ```
2. **Configure MQTT broker** in `config/mqtt_config.json`
3. **Run base station**:
   ```bash
   python mqtt_subscriber.py
   ```

### 3. MQTT Broker Setup

Install and configure an MQTT broker (e.g., Mosquitto):

**Windows:**
```powershell
# Install Mosquitto
choco install mosquitto
# Start broker
mosquitto -v
```

**Linux/macOS:**
```bash
# Install Mosquitto
sudo apt install mosquitto mosquitto-clients  # Ubuntu/Debian
brew install mosquitto  # macOS

# Start broker
mosquitto -v
```

## Data Format

### Telemetry Data
```json
{
  "cansat_id": "CANSAT_001",
  "timestamp": 123456789,
  "temperature_dht": 23.5,
  "humidity": 65.2,
  "temperature_bmp": 23.8,
  "pressure": 1013.25,
  "altitude": 150.5,
  "rssi": -45,
  "free_heap": 234567
}
```

### MQTT Topics
- `cansat/telemetry` - Main telemetry data
- `CANSAT_001/status` - CanSat status updates
- `CANSAT_001/commands` - Remote commands to CanSat

## Configuration

### ESP32 Configuration
Edit the following constants in `src/main.cpp`:
- WiFi credentials
- MQTT broker settings
- Sensor pins and types
- Telemetry interval
- CanSat ID

### Base Station Configuration
Edit `base_station/config/mqtt_config.json`:
- MQTT broker address and port
- Authentication credentials
- Topic subscriptions
- QoS settings

## Project Structure

```
cansat-project/
├── platformio.ini          # PlatformIO configuration
├── src/
│   └── main.cpp            # ESP32 firmware
├── base_station/           # Ground station code
│   ├── mqtt_subscriber.py  # MQTT data receiver
│   ├── config/
│   │   └── mqtt_config.json
│   ├── data/               # Data storage
│   ├── requirements.txt    # Python dependencies
│   └── README.md
└── README.md              # This file
```

## Features

### Current Features
- ✅ Environmental sensor data collection (temperature, humidity, pressure, altitude)
- ✅ WiFi connectivity with auto-reconnect
- ✅ MQTT communication with JSON data format
- ✅ Base station data logging
- ✅ Real-time telemetry monitoring
- ✅ Remote command support
- ✅ Error handling and sensor validation

### Planned Features
- 🔄 Web-based dashboard
- 🔄 Data visualization and graphing
- 🔄 GPS location tracking
- 🔄 Data export (CSV, Excel)
- 🔄 Alert system for anomalies
- 🔄 Historical data analysis
- 🔄 Mobile app integration

## Troubleshooting

### Common Issues

**CanSat not connecting to WiFi:**
- Check WiFi credentials
- Ensure network is 2.4GHz (ESP32 doesn't support 5GHz)
- Check signal strength

**MQTT connection failed:**
- Verify broker IP address and port
- Check firewall settings
- Ensure broker is running

**Sensor readings show -999:**
- Check sensor wiring
- Verify sensor I2C addresses
- Check power supply voltage

**Base station not receiving data:**
- Verify MQTT broker configuration
- Check topic names match
- Ensure Python dependencies are installed

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is open source and available under the MIT License.

## Acknowledgments

- Adafruit for sensor libraries
- PlatformIO for development platform
- Eclipse Mosquitto for MQTT broker

## Contact

For questions or support, please open an issue on GitHub.

---

**Happy CanSat flying! 🚀**
