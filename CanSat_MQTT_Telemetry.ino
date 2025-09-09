/*
 * CanSat Kenya Mission Control - ESP32 Telemetry System
 * 
 * This code reads sensor data from DHT11/22, BMP180, and MPU6050 sensors
 * and sends it via MQTT to the mission control dashboard.
 * 
 * Hardware Requirements:
 * - ESP32 Development Board
 * - DHT11/DHT22 Temperature & Humidity Sensor (Pin 18)
 * - BMP180 Pressure & Temperature Sensor (I2C: SDA=21, SCL=22)
 * - MPU6050 Accelerometer & Gyroscope (I2C: SDA=21, SCL=22)
 * 
 * Libraries Required (Install via Arduino IDE Library Manager):
 * - WiFi (ESP32 built-in)
 * - PubSubClient by Nick O'Leary
 * - DHT sensor library by Adafruit
 * - Adafruit BMP085 Library
 * - MPU6050_light by rfetick
 * - ArduinoJson by Benoit Blanchon
 * 
 * Setup Instructions:
 * 1. Update WiFi credentials below
 * 2. Update MQTT broker IP address
 * 3. Upload to ESP32
 * 4. Open Serial Monitor at 115200 baud
 * 5. Start MQTT broker on your computer
 * 6. Launch mission control dashboard
 */

#include <WiFi.h>
#include <PubSubClient.h>
#include <DHT.h>
#include <Adafruit_BMP085.h>
#include <MPU6050_light.h>
#include <ArduinoJson.h>
#include <Wire.h>

// ============================================
// CONFIGURATION - UPDATE THESE VALUES
// ============================================

// WiFi credentials
const char* ssid = "YOUR_WIFI_SSID";        // Replace with your WiFi name
const char* password = "YOUR_WIFI_PASSWORD"; // Replace with your WiFi password

// MQTT broker settings
const char* mqtt_server = "192.168.1.100";   // Replace with your computer's IP address
const int mqtt_port = 1883;
const char* mqtt_user = "";                  // Optional - empty for local broker
const char* mqtt_password = "";              // Optional - empty for local broker
const char* mqtt_topic = "CANSAT_001/telemetry";

// Sensor pins and settings
#define DHT_PIN 18      // DHT sensor data pin
#define DHT_TYPE DHT11  // Change to DHT22 if using DHT22
#define I2C_SDA 21      // I2C SDA pin
#define I2C_SCL 22      // I2C SCL pin

// CanSat identification
const char* cansat_id = "CANSAT_001";

// ============================================
// GLOBAL VARIABLES AND OBJECTS
// ============================================

// Sensor objects
DHT dht(DHT_PIN, DHT_TYPE);
Adafruit_BMP085 bmp;
MPU6050 mpu(Wire);
WiFiClient espClient;
PubSubClient client(espClient);

// Status flags
bool mpuOK = false;
bool bmpOK = false;
bool dhtOK = false;

// Timing variables
unsigned long lastTelemetry = 0;
const unsigned long telemetryInterval = 5000;  // Send data every 5 seconds

// Sensor data structure
struct SensorData {
  float temperature_dht;
  float humidity;
  float temperature_bmp;
  float temperature_mpu;
  float pressure;
  float altitude;
  float accel_x, accel_y, accel_z;
  float gyro_x, gyro_y, gyro_z;
  float angle_x, angle_y, angle_z;
  unsigned long timestamp;
  int rssi;
};

// ============================================
// ARDUINO MAIN FUNCTIONS
// ============================================

void setup() {
  Serial.begin(115200);
  delay(2000);  // Give time for serial monitor to connect
  Serial.println("\n==================================================");
  Serial.println("🚀 CanSat MQTT System Starting Up");
  Serial.println("==================================================");
  
  // Initialize I2C for sensors
  Wire.begin(I2C_SDA, I2C_SCL);
  Serial.println("[INFO] Starting sensor initialization...");
  
  // Initialize DHT sensor
  dht.begin();
  Serial.println("[OK] DHT sensor initialized");
  dhtOK = true;
  
  // Initialize MPU6050
  byte mpuStatus = mpu.begin();
  if (mpuStatus == 0) {
    Serial.println("[OK] MPU6050 connected");
    mpu.calcOffsets(true, true);
    Serial.println("[OK] MPU6050 calibration complete");
    mpuOK = true;
  } else {
    Serial.print("[ERROR] MPU6050 connection failed. Status: ");
    Serial.println(mpuStatus);
    mpuOK = false;
  }
  
  // Initialize BMP180
  if (bmp.begin()) {
    Serial.println("[OK] BMP180 connected");
    bmpOK = true;
  } else {
    Serial.println("[ERROR] BMP180 not detected. Check wiring.");
    bmpOK = false;
  }
  
  // Initialize WiFi and MQTT
  Serial.println("\n[INFO] Starting network initialization...");
  setupWiFi();
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(mqttCallback);
  
  Serial.println("\n✅ CanSat initialization complete!");
  Serial.println("🔄 Starting main loop...\n");
}

void loop() {
  // Maintain MQTT connection
  if (!client.connected()) {
    Serial.println("🔄 MQTT disconnected, attempting reconnection...");
    reconnectMQTT();
  }
  client.loop();
  
  // Send telemetry data
  if (millis() - lastTelemetry > telemetryInterval) {
    Serial.print("⏰ Time to send telemetry. MQTT connected: ");
    Serial.println(client.connected() ? "Yes" : "No");
    sendTelemetry();
    lastTelemetry = millis();
  }
  
  delay(100);
}

// ============================================
// WIFI SETUP FUNCTION
// ============================================

void setupWiFi() {
  Serial.print("Connecting to WiFi");
  WiFi.begin(ssid, password);
  
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  
  Serial.println();
  Serial.println("WiFi connected!");
  Serial.print("IP address: ");
  Serial.println(WiFi.localIP());
  Serial.print("Signal strength (RSSI): ");
  Serial.println(WiFi.RSSI());
  Serial.print("Gateway: ");
  Serial.println(WiFi.gatewayIP());
  Serial.print("DNS: ");
  Serial.println(WiFi.dnsIP());
  
  // Test ping to MQTT broker
  Serial.print("Testing connection to MQTT broker at ");
  Serial.print(mqtt_server);
  Serial.println("...");
  
  WiFiClient testClient;
  if (testClient.connect(mqtt_server, mqtt_port)) {
    Serial.println("✅ MQTT broker is reachable!");
    testClient.stop();
  } else {
    Serial.println("❌ Cannot reach MQTT broker!");
    Serial.println("Check if the IP address is correct and broker is running.");
  }
}

// ============================================
// MQTT FUNCTIONS
// ============================================

void reconnectMQTT() {
  while (!client.connected()) {
    Serial.print("Attempting MQTT connection to ");
    Serial.print(mqtt_server);
    Serial.print(":");
    Serial.print(mqtt_port);
    Serial.print("...");
    
    String clientId = "CanSat-";
    clientId += String(random(0xffff), HEX);
    
    // Attempt to connect
    if (client.connect(clientId.c_str(), mqtt_user, mqtt_password)) {
      Serial.println("Connected to MQTT broker!");
      
      // Subscribe to command topic
      String commandTopic = String(cansat_id) + "/commands";
      client.subscribe(commandTopic.c_str());
      Serial.print("Subscribed to: ");
      Serial.println(commandTopic);
    } else {
      Serial.print("Failed, rc=");
      Serial.print(client.state());
      
      // Explain error codes
      switch(client.state()) {
        case -4: Serial.println(" (Connection timeout)"); break;
        case -3: Serial.println(" (Connection lost)"); break;
        case -2: Serial.println(" (Connect failed)"); break;
        case -1: Serial.println(" (Disconnected)"); break;
        case 1: Serial.println(" (Bad protocol)"); break;
        case 2: Serial.println(" (Bad client ID)"); break;
        case 3: Serial.println(" (Unavailable)"); break;
        case 4: Serial.println(" (Bad credentials)"); break;
        case 5: Serial.println(" (Unauthorized)"); break;
        default: Serial.println(" (Unknown error)"); break;
      }
      
      Serial.println("Retrying in 5 seconds...");
      delay(5000);
    }
  }
}

void mqttCallback(char* topic, byte* payload, unsigned int length) {
  String message;
  for (int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  
  Serial.print("Received command: ");
  Serial.println(message);
  
  // Handle commands
  if (message == "STATUS") {
    sendStatus();
  } else if (message == "CALIBRATE") {
    if (mpuOK) {
      Serial.println("[INFO] Calibrating MPU6050...");
      mpu.calcOffsets(true, true);
      Serial.println("[OK] MPU6050 calibration complete");
    }
  } else if (message == "RESET_SENSORS") {
    Serial.println("[INFO] Resetting sensor status flags...");
    mpuOK = false;
    bmpOK = false;
    dhtOK = false;
  }
}

void sendTelemetry() {
  SensorData data = readSensors();
  
  // Check if MQTT client is connected before sending
  if (!client.connected()) {
    Serial.println("❌ MQTT not connected, cannot send telemetry");
    return;
  }
  
  // Create ultra-compact JSON payload
  DynamicJsonDocument doc(256);  // Reduced to 256 bytes
  doc["i"] = cansat_id;
  doc["t"] = data.timestamp;
  doc["td"] = round(data.temperature_dht * 10) / 10;  // 1 decimal place
  doc["h"] = round(data.humidity);                     // No decimals
  doc["tb"] = round(data.temperature_bmp * 10) / 10;
  doc["tm"] = round(data.temperature_mpu * 10) / 10;
  doc["p"] = round(data.pressure);
  doc["a"] = round(data.altitude);
  doc["ax"] = round(data.accel_x * 100) / 100;        // 2 decimal places
  doc["ay"] = round(data.accel_y * 100) / 100;
  doc["az"] = round(data.accel_z * 100) / 100;
  doc["gx"] = round(data.gyro_x);
  doc["gy"] = round(data.gyro_y);
  doc["gz"] = round(data.gyro_z);
  doc["r"] = data.rssi;
  doc["m"] = ESP.getFreeHeap() / 1000;  // Memory in KB
  doc["ok"] = (dhtOK ? 1 : 0) + (bmpOK ? 2 : 0) + (mpuOK ? 4 : 0);  // Status bits
  
  String payload;
  serializeJson(doc, payload);
  
  Serial.print("📤 Publishing telemetry (");
  Serial.print(payload.length());
  Serial.print(" bytes): ");
  
  // Publish to MQTT with QoS 0 and retain false
  bool result = client.publish(mqtt_topic, payload.c_str(), false);
  
  if (result) {
    Serial.println("✅ Telemetry sent successfully");
    Serial.println(payload);
  } else {
    Serial.println("❌ Failed to send telemetry");
    Serial.print("MQTT state: ");
    Serial.println(client.state());
    Serial.print("Payload length: ");
    Serial.println(payload.length());
  }
}

void sendStatus() {
  DynamicJsonDocument doc(256);
  doc["cansat_id"] = cansat_id;
  doc["status"] = "OK";
  doc["uptime"] = millis();
  doc["wifi_rssi"] = WiFi.RSSI();
  doc["free_heap"] = ESP.getFreeHeap();
  
  String payload;
  serializeJson(doc, payload);
  
  String statusTopic = String(cansat_id) + "/status";
  client.publish(statusTopic.c_str(), payload.c_str());
}

// ============================================
// SENSOR READING FUNCTION
// ============================================

SensorData readSensors() {
  SensorData data;
  data.timestamp = millis();
  data.rssi = WiFi.RSSI();
  
  // Initialize all values to error state
  data.temperature_dht = -999;
  data.humidity = -999;
  data.temperature_bmp = -999;
  data.temperature_mpu = -999;
  data.pressure = -999;
  data.altitude = -999;
  data.accel_x = -999; data.accel_y = -999; data.accel_z = -999;
  data.gyro_x = -999; data.gyro_y = -999; data.gyro_z = -999;
  data.angle_x = -999; data.angle_y = -999; data.angle_z = -999;
  
  // Read DHT sensor
  if (dhtOK) {
    float temp = dht.readTemperature();
    float hum = dht.readHumidity();
    
    if (!isnan(temp) && !isnan(hum)) {
      data.temperature_dht = temp;
      data.humidity = hum;
    } else {
      Serial.println("[WARNING] Failed to read from DHT sensor!");
      dhtOK = false;  // Mark as failed for retry logic
    }
  }
  
  // Read BMP180 sensor
  if (bmpOK) {
    float temp = bmp.readTemperature();
    long pressure = bmp.readPressure();
    float alt = bmp.readAltitude(101325);  // Standard sea level pressure
    
    if (!isnan(temp) && pressure > 0) {
      data.temperature_bmp = temp;
      data.pressure = pressure / 100.0F;  // Convert Pa to hPa
      data.altitude = alt;
    } else {
      Serial.println("[WARNING] Failed to read from BMP180 sensor!");
      bmpOK = false;  // Mark as failed for retry logic
    }
  }
  
  // Read MPU6050 sensor
  if (mpuOK) {
    mpu.update();
    data.temperature_mpu = mpu.getTemp();
    data.accel_x = mpu.getAccX();
    data.accel_y = mpu.getAccY();
    data.accel_z = mpu.getAccZ();
    data.gyro_x = mpu.getGyroX();
    data.gyro_y = mpu.getGyroY();
    data.gyro_z = mpu.getGyroZ();
    data.angle_x = mpu.getAngleX();
    data.angle_y = mpu.getAngleY();
    data.angle_z = mpu.getAngleZ();
  }
  
  // Retry failed sensors (like in your test code)
  static unsigned long lastRetry = 0;
  if (millis() - lastRetry > 10000) {  // Retry every 10 seconds
    if (!mpuOK) {
      Serial.println("[INFO] Retrying MPU6050...");
      byte status = mpu.begin();
      if (status == 0) {
        Serial.println("[OK] MPU6050 recovered");
        mpu.calcOffsets(true, true);
        mpuOK = true;
      }
    }
    
    if (!bmpOK) {
      Serial.println("[INFO] Retrying BMP180...");
      if (bmp.begin()) {
        Serial.println("[OK] BMP180 recovered");
        bmpOK = true;
      }
    }
    
    if (!dhtOK) {
      Serial.println("[INFO] Retrying DHT...");
      dht.begin();
      dhtOK = true;  // DHT doesn't have a proper begin() return value
    }
    
    lastRetry = millis();
  }
  
  return data;
}
