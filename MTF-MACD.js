//@version=6
// MIT license
indicator(title="Multi-Timeframe MACD with Color Mix (Nikko)", shorttitle="MTF MACD")

// Input parameters
fast_length = input(title="Fast Length", defval=12)
slow_length = input(title="Slow Length", defval=26)
src = input(title="Source", defval=close)
signal_length = input.int(title="Signal Smoothing", minval=1, maxval=50, defval=9)
ma_type = input.string(title="MA Type", defval="EMA", options=["SMA", "EMA"])

// Customizable timeframes with on/off options
tf_15m = input.timeframe(title="15m Timeframe", defval="15")  // For background
tf_1h  = input.timeframe(title="1H Timeframe", defval="60")
tf_1d  = input.timeframe(title="1D Timeframe", defval="1D")
tf_1w  = input.timeframe(title="1W Timeframe", defval="1W")

enable_15m       = input.bool(title="Enable 15m Background", defval=true)
enable_1h        = input.bool(title="Enable 1H", defval=true)
enable_1d        = input.bool(title="Enable 1D", defval=true)
enable_1w        = input.bool(title="Enable 1W", defval=true)
enable_background = input.bool(title="Enable Background", defval=true)

// Alert thresholds (in percentage)
threshold_low = input.float(title="Lower Threshold (%)", defval=10.0, minval=0.0, maxval=50.0)
threshold_high = input.float(title="Upper Threshold (%)", defval=90.0, minval=50.0, maxval=100.0)

// Lookback period for scaling
lookback = input.int(title="Lookback Period", defval=50, minval=10, maxval=500)

// Background transparency (default 25%)
Background_transparency = input.int(title="Background Transparency (%)", defval=75, minval=0, maxval=100)

// Calculate MACD for each timeframe
[macd_15m, signal_15m, _] = request.security(syminfo.tickerid, tf_15m, [ta.ema(src, fast_length) - ta.ema(src, slow_length), ta.ema(ta.ema(src, fast_length) - ta.ema(src, slow_length), signal_length), 0], lookahead=barmerge.lookahead_on)
[macd_1h, signal_1h, _]  = request.security(syminfo.tickerid, tf_1h,  [ta.ema(src, fast_length) - ta.ema(src, slow_length), ta.ema(ta.ema(src, fast_length) - ta.ema(src, slow_length), signal_length), 0], lookahead=barmerge.lookahead_on)
[macd_1d, signal_1d, _]  = request.security(syminfo.tickerid, tf_1d,  [ta.ema(src, fast_length) - ta.ema(src, slow_length), ta.ema(ta.ema(src, fast_length) - ta.ema(src, slow_length), signal_length), 0], lookahead=barmerge.lookahead_on)
[macd_1w, signal_1w, _]  = request.security(syminfo.tickerid, tf_1w,  [ta.ema(src, fast_length) - ta.ema(src, slow_length), ta.ema(ta.ema(src, fast_length) - ta.ema(src, slow_length), signal_length), 0], lookahead=barmerge.lookahead_on)

// Histogram for each timeframe
hist_15m = (macd_15m - signal_15m) / 3.0
hist_1h  = (macd_1h - signal_1h) / 3.0
hist_1d  = (macd_1d - signal_1d) / 3.0
hist_1w  = (macd_1w - signal_1w) / 3.0

// Background color as gradient from red -> green using normalized 15m MACD
var color background_color = color.black
if enable_background and enable_15m
    hist_15m_min = ta.lowest(hist_15m, lookback)
    hist_15m_max = ta.highest(hist_15m, lookback)
    hist_15m_range = hist_15m_max - hist_15m_min
    
    // Normalize hist_15m to 0..1
    norm_value = (hist_15m - hist_15m_min) / math.max(hist_15m_range, 1e-10)
    norm_value := math.min(math.max(norm_value, 0.0), 1.0)
    
    // Interpolate between red (255,0,0) and green (0,255,0)
    r_val = math.round(255 * (1 - norm_value))
    g_val = math.round(255 * norm_value)
    b_val = 0
    
    background_color := color.rgb(r_val, g_val, b_val, Background_transparency)

// Apply transparency
transparent_background_color = color.new(background_color, Background_transparency)
bgcolor(transparent_background_color)

// Foreground colors
color_1h = enable_1h and hist_1h >= 0 ? #0000FF : #000000
color_1d = enable_1d and hist_1d >= 0 ? #00FF00 : #000000
color_1w = enable_1w and hist_1w >= 0 ? #FF0000 : #000000

// Bullish percentage
bullish_count = (enable_1h and hist_1h >= 0 ? 1 : 0) + (enable_1d and hist_1d >= 0 ? 1 : 0) + (enable_1w and hist_1w >= 0 ? 1 : 0)
bullish_total = (enable_1h ? 1 : 0) + (enable_1d ? 1 : 0) + (enable_1w ? 1 : 0)
bullish_pct   = bullish_total > 0 ? (bullish_count / bullish_total) * 100.0 : 0.0

// Final mixed color
r = (enable_1w and hist_1w >= 0 ? 255 : 0)
g = (enable_1d and hist_1d >= 0 ? 255 : 0)
b = (enable_1h and hist_1h >= 0 ? 255 : 0)
final_color = color.rgb(math.min(r, 255), math.min(g, 255), math.min(b, 255))

// Current timeframe MACD
macd_current   = ta.ema(src, fast_length) - ta.ema(src, slow_length)
signal_current = ta.ema(macd_current, signal_length)
hist_current   = macd_current - signal_current
ema_hist       = ta.ema(hist_current, signal_length)

// Scaling values
hist_min = ta.lowest(hist_current, lookback)
hist_max = ta.highest(hist_current, lookback)
range_size = hist_max - hist_min
macd_scaled   = ((macd_current - hist_min) / range_size) * 100.0
signal_scaled = ((signal_current - hist_min) / range_size) * 100.0
hist_scaled   = (hist_current - hist_min) / (hist_max - hist_min) * 99.0
ema_scaled    = (ema_hist - hist_min) / (hist_max - hist_min) * 99.0

// Clamp values
macd_scaled   := math.max(macd_scaled, 0)
signal_scaled := math.max(signal_scaled, 0)
hist_scaled   := math.min(math.max(hist_scaled, 0), 99)
ema_scaled    := math.min(math.max(ema_scaled, 0), 99)

// Plotting
hline(0, "Zero Line", color=color.new(#787B86, 50))
plot(hist_scaled,   title="Histogram",        style=plot.style_columns, color=final_color)
plot(ema_scaled*3,    title="EMA of Histogram", color=final_color, linewidth=3)
plot(macd_scaled,   title="MACD",             color=#2962FF)
plot(signal_scaled, title="Signal",           color=#FF6D00)

// Alerts
alertcondition(bullish_pct < threshold_low,  title="Bearish Alert", message="MACD bullish percentage dropped below threshold")
alertcondition(bullish_pct > threshold_high, title="Bullish Alert", message="MACD bullish percentage rose above threshold")
