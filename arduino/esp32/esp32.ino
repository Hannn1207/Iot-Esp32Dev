#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include "DHT.h"

// Wi-Fi Credentials
const char* ssid = "MyPhone";
const char* password = "farhan12";

// MQTT Broker Credentials
const char* mqtt_server = "172.20.10.4";
const int mqtt_port = 1883;
const char* mqtt_topic = "monitoring/data";

// Sensor Configuration
#define DHTPIN 4        // DHT11 data pin
#define DHTTYPE DHT11

#define SOUNDPIN 34     // ⭐ FIX: KY-037 AO ke GPIO32 (ADC1)

DHT dht(DHTPIN, DHTTYPE);
WiFiClient espClient;
PubSubClient client(espClient);

unsigned long lastMsg = 0;

void setup() {
  Serial.begin(115200);
  dht.begin();
  setup_wifi();
  client.setServer(mqtt_server, mqtt_port);
}

void setup_wifi() {
  delay(10);
  Serial.println("Connecting to Wi-Fi...");
  WiFi.begin(ssid, password);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("\nWi-Fi Connected.");
}

void reconnect() {
  while (!client.connected()) {
    Serial.print("Connecting to MQTT Broker...");
    if (client.connect("ESP32-ServerRoom")) {
      Serial.println("Connected.");
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      Serial.println(" try again in 5 seconds");
      delay(5000);
    }
  }
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  unsigned long now = millis();

  if (now - lastMsg > 5000) {
    lastMsg = now;

    // 🌡️ Read DHT11
    float temp = dht.readTemperature();

    // 🎤 Read sound (analog)
    int soundRaw = analogRead(SOUNDPIN);

    // 🔥 filter noise saat sensor dilepas
    if (soundRaw < 80) {
      soundRaw = 0;
    }

    // mapping ke dB simulasi
    int soundDb = map(soundRaw, 0, 4095, 40, 100);

    // check error sensor suhu
    if (isnan(temp)) {
      Serial.println(F("Failed to read from DHT sensor!"));
      return;
    }

    // JSON payload
    JsonDocument doc;
    doc["temperature"] = temp;
    doc["sound"] = soundDb;
    doc["deviceId"] = "ESP32-01";

    char buffer[256];
    serializeJson(doc, buffer);

    Serial.print("Publishing: ");
    Serial.println(buffer);

    client.publish(mqtt_topic, buffer);
  }
}