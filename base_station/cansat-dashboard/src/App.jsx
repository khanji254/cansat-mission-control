import { useState, useEffect, useRef } from 'react'
import mqtt from 'mqtt'
import { 
  Chart as ChartJS, 
  CategoryScale, 
  LinearScale, 
  PointElement, 
  LineElement, 
  Title, 
  Tooltip, 
  Legend,
  Filler
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import { 
  Wifi, 
  WifiOff, 
  Thermometer, 
  Droplets, 
  Wind, 
  Mountain, 
  Activity,
  Zap,
  HardDrive,
  Satellite
} from 'lucide-react'
import './App.css'

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

function App() {
  const [isConnected, setIsConnected] = useState(false)
  const [sensorData, setSensorData] = useState({
    temperature: 0,
    humidity: 0,
    pressure: 0,
    altitude: 0,
    accelerometer: { x: 0, y: 0, z: 0 },
    gyroscope: { x: 0, y: 0, z: 0 },
    rssi: 0,
    memory: 0
  })
  const [dataHistory, setDataHistory] = useState({
    temperature: [],
    humidity: [],
    pressure: [],
    altitude: [],
    timestamps: []
  })
  const [connectionStatus, setConnectionStatus] = useState('Disconnected')
  const clientRef = useRef(null)
  const maxDataPoints = 50

  useEffect(() => {
    connectToMQTT()
    return () => {
      if (clientRef.current) {
        clientRef.current.end()
      }
    }
  }, [])

  const connectToMQTT = () => {
    try {
      setConnectionStatus('Connecting...')
      // Connect to our local WebSocket bridge
      const client = mqtt.connect('ws://localhost:9001', {
        reconnectPeriod: 5000,
        keepalive: 60,
        clean: true,
        clientId: `cansat_dashboard_${Math.random().toString(16).substr(2, 8)}`
      })

      client.on('connect', () => {
        console.log('Connected to MQTT bridge')
        setIsConnected(true)
        setConnectionStatus('Connected')
        client.subscribe('CANSAT_001/telemetry', (err) => {
          if (err) {
            console.error('Subscription error:', err)
          } else {
            console.log('Subscribed to telemetry topic')
          }
        })
      })

      client.on('message', (topic, message) => {
        try {
          const data = JSON.parse(message.toString())
          updateSensorData(data)
        } catch (error) {
          console.error('Error parsing MQTT message:', error)
        }
      })

      client.on('error', (error) => {
        console.error('MQTT connection error:', error)
        setConnectionStatus('Connection Error')
      })

      client.on('offline', () => {
        console.log('MQTT client offline')
        setIsConnected(false)
        setConnectionStatus('Offline')
      })

      client.on('reconnect', () => {
        console.log('MQTT client reconnecting')
        setConnectionStatus('Reconnecting...')
      })

      clientRef.current = client
    } catch (error) {
      console.error('Failed to connect to MQTT:', error)
      setConnectionStatus('Failed to Connect')
    }
  }

  const updateSensorData = (data) => {
    // Parse the incoming telemetry data
    const newSensorData = {
      temperature: data.td || data.temperature || 0,
      humidity: data.h || data.humidity || 0,
      pressure: data.p || data.pressure || 0,
      altitude: data.a || data.altitude || 0,
      accelerometer: {
        x: data.ax || 0,
        y: data.ay || 0,
        z: data.az || 0
      },
      gyroscope: {
        x: data.gx || 0,
        y: data.gy || 0,
        z: data.gz || 0
      },
      rssi: data.r || data.rssi || 0,
      memory: data.m || data.memory || 0
    }

    setSensorData(newSensorData)

    // Update history for charts
    const timestamp = new Date().toLocaleTimeString()
    setDataHistory(prev => {
      const newHistory = {
        temperature: [...prev.temperature, newSensorData.temperature].slice(-maxDataPoints),
        humidity: [...prev.humidity, newSensorData.humidity].slice(-maxDataPoints),
        pressure: [...prev.pressure, newSensorData.pressure].slice(-maxDataPoints),
        altitude: [...prev.altitude, newSensorData.altitude].slice(-maxDataPoints),
        timestamps: [...prev.timestamps, timestamp].slice(-maxDataPoints)
      }
      return newHistory
    })
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: '#fff'
        }
      },
      title: {
        display: false
      }
    },
    scales: {
      x: {
        ticks: { color: '#fff' },
        grid: { color: 'rgba(255,255,255,0.1)' }
      },
      y: {
        ticks: { color: '#fff' },
        grid: { color: 'rgba(255,255,255,0.1)' }
      }
    },
    elements: {
      point: {
        radius: 2
      }
    }
  }

  const temperatureChart = {
    labels: dataHistory.timestamps,
    datasets: [{
      label: 'Temperature (°C)',
      data: dataHistory.temperature,
      borderColor: '#E67E22',
      backgroundColor: 'rgba(230, 126, 34, 0.1)',
      fill: true,
      tension: 0.3
    }]
  }

  const humidityChart = {
    labels: dataHistory.timestamps,
    datasets: [{
      label: 'Humidity (%)',
      data: dataHistory.humidity,
      borderColor: '#3498DB',
      backgroundColor: 'rgba(52, 152, 219, 0.1)',
      fill: true,
      tension: 0.3
    }]
  }

  const pressureChart = {
    labels: dataHistory.timestamps,
    datasets: [{
      label: 'Pressure (hPa)',
      data: dataHistory.pressure,
      borderColor: '#9B59B6',
      backgroundColor: 'rgba(155, 89, 182, 0.1)',
      fill: true,
      tension: 0.3
    }]
  }

  const altitudeChart = {
    labels: dataHistory.timestamps,
    datasets: [{
      label: 'Altitude (m)',
      data: dataHistory.altitude,
      borderColor: '#2ECC71',
      backgroundColor: 'rgba(46, 204, 113, 0.1)',
      fill: true,
      tension: 0.3
    }]
  }

  return (
    <div className="cansat-dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-content">
          <div className="logo-section">
            <Satellite className="logo-icon" />
            <h1>CanSat Kenya</h1>
            <span className="mission-control">Mission Control Dashboard</span>
          </div>
          <div className="connection-status">
            {isConnected ? <Wifi className="status-icon connected" /> : <WifiOff className="status-icon disconnected" />}
            <span className={`status-text ${isConnected ? 'connected' : 'disconnected'}`}>
              {connectionStatus}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="dashboard-main">
        {/* Sensor Cards */}
        <section className="sensor-grid">
          <div className="sensor-card temperature">
            <div className="sensor-header">
              <Thermometer className="sensor-icon" />
              <h3>Temperature</h3>
            </div>
            <div className="sensor-value">
              {sensorData.temperature.toFixed(1)}°C
            </div>
          </div>

          <div className="sensor-card humidity">
            <div className="sensor-header">
              <Droplets className="sensor-icon" />
              <h3>Humidity</h3>
            </div>
            <div className="sensor-value">
              {sensorData.humidity}%
            </div>
          </div>

          <div className="sensor-card pressure">
            <div className="sensor-header">
              <Wind className="sensor-icon" />
              <h3>Pressure</h3>
            </div>
            <div className="sensor-value">
              {sensorData.pressure} hPa
            </div>
          </div>

          <div className="sensor-card altitude">
            <div className="sensor-header">
              <Mountain className="sensor-icon" />
              <h3>Altitude</h3>
            </div>
            <div className="sensor-value">
              {sensorData.altitude} m
            </div>
          </div>

          <div className="sensor-card rssi">
            <div className="sensor-header">
              <Activity className="sensor-icon" />
              <h3>Signal Strength</h3>
            </div>
            <div className="sensor-value">
              {sensorData.rssi} dBm
            </div>
          </div>

          <div className="sensor-card memory">
            <div className="sensor-header">
              <HardDrive className="sensor-icon" />
              <h3>Memory</h3>
            </div>
            <div className="sensor-value">
              {sensorData.memory} KB
            </div>
          </div>
        </section>

        {/* Charts */}
        <section className="charts-grid">
          <div className="chart-card">
            <h3>Temperature Trend</h3>
            <div className="chart-container">
              <Line data={temperatureChart} options={chartOptions} />
            </div>
          </div>

          <div className="chart-card">
            <h3>Humidity Trend</h3>
            <div className="chart-container">
              <Line data={humidityChart} options={chartOptions} />
            </div>
          </div>

          <div className="chart-card">
            <h3>Pressure Trend</h3>
            <div className="chart-container">
              <Line data={pressureChart} options={chartOptions} />
            </div>
          </div>

          <div className="chart-card">
            <h3>Altitude Trend</h3>
            <div className="chart-container">
              <Line data={altitudeChart} options={chartOptions} />
            </div>
          </div>
        </section>

        {/* Accelerometer & Gyroscope */}
        <section className="motion-grid">
          <div className="motion-card">
            <h3>Accelerometer</h3>
            <div className="motion-values">
              <div className="motion-axis">
                <span className="axis-label">X:</span>
                <span className="axis-value">{sensorData.accelerometer.x.toFixed(2)}g</span>
              </div>
              <div className="motion-axis">
                <span className="axis-label">Y:</span>
                <span className="axis-value">{sensorData.accelerometer.y.toFixed(2)}g</span>
              </div>
              <div className="motion-axis">
                <span className="axis-label">Z:</span>
                <span className="axis-value">{sensorData.accelerometer.z.toFixed(2)}g</span>
              </div>
            </div>
          </div>

          <div className="motion-card">
            <h3>Gyroscope</h3>
            <div className="motion-values">
              <div className="motion-axis">
                <span className="axis-label">X:</span>
                <span className="axis-value">{sensorData.gyroscope.x.toFixed(2)}°/s</span>
              </div>
              <div className="motion-axis">
                <span className="axis-label">Y:</span>
                <span className="axis-value">{sensorData.gyroscope.y.toFixed(2)}°/s</span>
              </div>
              <div className="motion-axis">
                <span className="axis-label">Z:</span>
                <span className="axis-value">{sensorData.gyroscope.z.toFixed(2)}°/s</span>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
