package com.chromaatelier.app

import com.getcapacitor.BridgeActivity
import com.chromaatelier.app.plugins.HueGyroPlugin
import com.chromaatelier.app.plugins.AtelierHapticsPlugin

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: android.os.Bundle?) {
        registerPlugin(HueGyroPlugin::class.java)
        registerPlugin(AtelierHapticsPlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}
