# Base Station Code

This directory contains the base station code for receiving and processing CanSat telemetry data.

## Structure

- `mqtt_subscriber.py` - MQTT client to receive telemetry data
- `data_logger.py` - Logs received data to files
- `web_dashboard/` - Web-based dashboard for real-time monitoring
- `config/` - Configuration files
- `data/` - Data storage directory

## Setup Instructions

1. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```

2. Configure MQTT broker settings in `config/mqtt_config.json`

3. Run the base station:
   ```bash
   python mqtt_subscriber.py
   ```

## TODO

- [ ] Implement MQTT subscriber
- [ ] Create data logging system
- [ ] Build web dashboard
- [ ] Add data visualization
- [ ] Implement alerts system
- [ ] Add data export functionality
