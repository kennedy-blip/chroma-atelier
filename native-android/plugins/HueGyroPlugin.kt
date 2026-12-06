package com.chromaatelier.app.plugins

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "HueGyro")
class HueGyroPlugin : Plugin(), SensorEventListener {
    private var manager: SensorManager? = null
    private var active = false

    @PluginMethod
    fun start(call: PluginCall) {
        val service = context.getSystemService(Context.SENSOR_SERVICE) as SensorManager
        val sensor = service.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
        if (sensor == null) {
            call.reject("Rotation-vector sensor unavailable")
            return
        }
        manager = service
        active = service.registerListener(this, sensor, SensorManager.SENSOR_DELAY_FASTEST, 5000)
        val result = JSObject()
        result.put("active", active)
        result.put("sensor", "TYPE_ROTATION_VECTOR")
        result.put("requestedPeriodMicros", 5000)
        call.resolve(result)
    }

    @PluginMethod
    fun stop(call: PluginCall) {
        manager?.unregisterListener(this)
        active = false
        call.resolve(JSObject())
    }

    override fun onSensorChanged(event: SensorEvent?) {
        if (!active || event == null) return
        val matrix = FloatArray(9)
        val orientation = FloatArray(3)
        SensorManager.getRotationMatrixFromVector(matrix, event.values)
        SensorManager.getOrientation(matrix, orientation)
        val hue = ((Math.toDegrees(orientation[0].toDouble()) + 360.0) % 360.0).toFloat()
        val payload = JSObject()
        payload.put("hue", hue)
        payload.put("timestampNanos", event.timestamp.toDouble())
        notifyListeners("hueChange", payload)
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

    override fun handleOnDestroy() {
        manager?.unregisterListener(this)
        active = false
        super.handleOnDestroy()
    }
}
