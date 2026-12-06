package com.chromaatelier.app.plugins

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "AtelierHaptics")
class AtelierHapticsPlugin : Plugin() {
    @PluginMethod
    fun tick(call: PluginCall) {
        val vibrator = if (Build.VERSION.SDK_INT >= 31) {
            val service = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
            service.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            context.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
        }
        if (!vibrator.hasVibrator()) {
            call.resolve(JSObject())
            return
        }
        if (Build.VERSION.SDK_INT >= 26) vibrator.vibrate(VibrationEffect.createOneShot(14, 45))
        else {
            @Suppress("DEPRECATION")
            vibrator.vibrate(14)
        }
        call.resolve()
    }
}
