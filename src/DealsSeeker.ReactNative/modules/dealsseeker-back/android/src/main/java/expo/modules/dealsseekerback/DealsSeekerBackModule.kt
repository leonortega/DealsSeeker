package expo.modules.dealsseekerback

import android.app.Activity
import android.os.Build
import android.window.OnBackInvokedCallback
import android.window.OnBackInvokedDispatcher
import androidx.annotation.RequiresApi
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Android system Back for the app shell (APP.SHELL.001-R18).
 *
 * The app enables predictive back (`android:enableOnBackInvokedCallback`), and in
 * that mode the platform dispatches Back through `OnBackInvokedDispatcher`
 * instead of the legacy `Activity.onBackPressed` path React Native's
 * `BackHandler` listens to. This module registers the modern callback so the JS
 * shell can answer Back (close a sheet, leave the immersive view, or ask before
 * exiting) instead of the activity finishing on its own.
 *
 * API 33 is the first release with the dispatcher; older devices keep React
 * Native's `BackHandler`, which the shell also registers. `setEnabled(false)`
 * restores the default Back behaviour.
 */
class DealsSeekerBackModule : Module() {
  private var invokedCallback: OnBackInvokedCallback? = null

  private fun activity(): Activity? = appContext.currentActivity

  @RequiresApi(Build.VERSION_CODES.TIRAMISU)
  private fun enablePredictive(activity: Activity) {
    if (invokedCallback == null) {
      invokedCallback = OnBackInvokedCallback { sendEvent(EVENT_BACK_INVOKED) }
    }
    activity.onBackInvokedDispatcher.registerOnBackInvokedCallback(
      OnBackInvokedDispatcher.PRIORITY_DEFAULT,
      invokedCallback!!
    )
  }

  @RequiresApi(Build.VERSION_CODES.TIRAMISU)
  private fun disablePredictive(activity: Activity) {
    invokedCallback?.let { activity.onBackInvokedDispatcher.unregisterOnBackInvokedCallback(it) }
    invokedCallback = null
  }

  private fun setEnabled(enabled: Boolean) {
    val activity = activity() ?: return
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
      return
    }

    if (enabled) {
      enablePredictive(activity)
      return
    }
    disablePredictive(activity)
  }

  override fun definition() = ModuleDefinition {
    Name("DealsSeekerBack")

    Events(EVENT_BACK_INVOKED)

    Function("setEnabled") { enabled: Boolean ->
      setEnabled(enabled)
    }

    OnDestroy {
      setEnabled(false)
    }
  }

  private companion object {
    const val EVENT_BACK_INVOKED = "backInvoked"
  }
}
