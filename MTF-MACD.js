//@version=6
indicator(title="MTF MACD (Nikko) v3", shorttitle="MTF MACD", overlay=true)

// ================= INPUTS =================

// MACD inputs
fast_length = input.int(12, "Fast Length")
slow_length = input.int(26, "Slow Length")
src = input(close, "Source")
signal_length = input.int(9, "Signal Smoothing")

// Timeframes
tf_15m = input.timeframe("15", "15m Timeframe")
tf_1h  = input.timeframe("60", "1H Timeframe")
tf_1d  = input.timeframe("1D", "1D Timeframe")
tf_1w  = input.timeframe("1W", "1W Timeframe")

enable_15m = input.bool(true, "Enable 15m Background")
enable_1h  = input.bool(true, "Enable 1H")
enable_1d  = input.bool(true, "Enable 1D")
enable_1w  = input.bool(true, "Enable 1W")
enable_background = input.bool(true, "Enable Background")

threshold_low  = input.float(30.0, "Lower Threshold (%)")
threshold_high = input.float(80.0, "Upper Threshold (%)")
lookback = input.int(50, "Lookback Period")
Background_transparency = input.int(75, "Background Transparency (%)")

// Toggle shapes
show_threshold_shapes = input.bool(true, "Show Threshold Buy/Sell Shapes")
show_rsi_div = input.bool(true, "Show RSI Divergence Shapes")

neg_scale = 0.5

// ================= CALCULATIONS =================

// --- MACD per timeframe
[macd_15m, signal_15m, _] = request.security(syminfo.tickerid, tf_15m, [ta.ema(src, fast_length)-ta.ema(src, slow_length), ta.ema(ta.ema(src, fast_length)-ta.ema(src, slow_length), signal_length), 0], lookahead=barmerge.lookahead_on)
[macd_1h, signal_1h, _]  = request.security(syminfo.tickerid, tf_1h,  [ta.ema(src, fast_length)-ta.ema(src, slow_length), ta.ema(ta.ema(src, fast_length)-ta.ema(src, slow_length), signal_length), 0], lookahead=barmerge.lookahead_on)
[macd_1d, signal_1d, _]  = request.security(syminfo.tickerid, tf_1d,  [ta.ema(src, fast_length)-ta.ema(src, slow_length), ta.ema(ta.ema(src, fast_length)-ta.ema(src, slow_length), signal_length), 0], lookahead=barmerge.lookahead_on)
[macd_1w, signal_1w, _]  = request.security(syminfo.tickerid, tf_1w,  [ta.ema(src, fast_length)-ta.ema(src, slow_length), ta.ema(ta.ema(src, fast_length)-ta.ema(src, slow_length), signal_length), 0], lookahead=barmerge.lookahead_on)

// Histogram
hist_15m = (macd_15m - signal_15m)/3.0
hist_1h  = (macd_1h - signal_1h)/3.0
hist_1d  = (macd_1d - signal_1d)/3.0
hist_1w  = (macd_1w - signal_1w)/3.0

// Background gradient
var color background_color = color.black
if enable_background and enable_15m
    hist_min = ta.lowest(hist_15m, lookback)
    hist_max = ta.highest(hist_15m, lookback)
    norm_value = (hist_15m - hist_min)/math.max(hist_max-hist_min, 1e-10)
    norm_value := math.min(math.max(norm_value, 0), 1)
    r_val = math.round(255*(1-norm_value))
    g_val = math.round(255*norm_value)
    background_color := color.rgb(r_val, g_val, 0, Background_transparency)
transparent_background_color = color.new(background_color, Background_transparency)
bgcolor(transparent_background_color)

// Foreground progressive MACD colors
get_intensity(val, pos_max, neg_min) =>
    intensity_pos = val>0 ? math.round(math.min(1.0, val/pos_max)*255) : 0
    intensity_neg = val<0 ? math.round(math.min(1.0, math.abs(val)/math.abs(neg_min))*255*neg_scale) : 0
    intensity = val>0 ? intensity_pos : (val<0 ? intensity_neg : 0)
    math.max(0, math.min(255, intensity))

pos_max_1h = math.max(ta.highest(hist_1h, lookback), 1e-10)
neg_min_1h = math.min(ta.lowest(hist_1h, lookback), -1e-10)
pos_max_1d = math.max(ta.highest(hist_1d, lookback), 1e-10)
neg_min_1d = math.min(ta.lowest(hist_1d, lookback), -1e-10)
pos_max_1w = math.max(ta.highest(hist_1w, lookback), 1e-10)
neg_min_1w = math.min(ta.lowest(hist_1w, lookback), -1e-10)

blue_intensity  = enable_1h ? get_intensity(hist_1h, pos_max_1h, neg_min_1h) : 0
green_intensity = enable_1d ? get_intensity(hist_1d, pos_max_1d, neg_min_1d) : 0
red_intensity   = enable_1w ? get_intensity(hist_1w, pos_max_1w, neg_min_1w) : 0

color_1h = color.rgb(0,0,blue_intensity)
color_1d = color.rgb(0,green_intensity,0)
color_1w = color.rgb(red_intensity,0,0)
final_color = color.rgb(red_intensity, green_intensity, blue_intensity)

// Bullish percentage
bullish_count = (enable_1h and hist_1h>=0?1:0) + (enable_1d and hist_1d>=0?1:0) + (enable_1w and hist_1w>=0?1:0)
bullish_total = (enable_1h?1:0)+(enable_1d?1:0)+(enable_1w?1:0)
bullish_pct = bullish_total>0 ? (bullish_count/bullish_total)*100 : 0
bullish_pct := math.min(math.max(bullish_pct,0),100)

// Current timeframe MACD scaling
macd_current = ta.ema(src,fast_length)-ta.ema(src,slow_length)
signal_current = ta.ema(macd_current, signal_length)
hist_current = macd_current - signal_current
ema_hist = ta.ema(hist_current, signal_length)

hist_min = ta.lowest(hist_current, lookback)
hist_max = ta.highest(hist_current, lookback)
hist_scaled = (hist_current - hist_min)/math.max(hist_max-hist_min, 1e-10)*99
ema_scaled  = (ema_hist - hist_min)/math.max(hist_max-hist_min, 1e-10)*99
hist_scaled := math.min(math.max(hist_scaled,0),99)
ema_scaled := math.min(math.max(ema_scaled,0),99)

// Plotting MACD
hline(0,"Zero Line", color=color.new(#787B86,50))
plot(hist_scaled, style=plot.style_columns, color=final_color, title="Histogram")
plot(ema_scaled*3, color=final_color, linewidth=3, title="EMA of Histogram")
plot(((macd_current - hist_min)/math.max(hist_max-hist_min,1e-10))*100, color=#2962FF, title="MACD")
plot(((signal_current - hist_min)/math.max(hist_max-hist_min,1e-10))*100, color=#FF6D00, title="Signal")


// Threshold shapes
plotshape(show_threshold_shapes and bullish_pct>threshold_high, title="Buy Signal", location=location.abovebar, style=shape.circle, size=size.tiny, color=color.green, force_overlay=true)
plotshape(show_threshold_shapes and bullish_pct<threshold_low, title="Sell Signal", location=location.belowbar, style=shape.circle, size=size.tiny, color=color.red, force_overlay=true)

// Alerts
alertcondition(bullish_pct < threshold_low,  title="Bearish Alert", message="MACD bullish % below threshold")
alertcondition(bullish_pct > threshold_high, title="Bullish Alert", message="MACD bullish % above threshold")
