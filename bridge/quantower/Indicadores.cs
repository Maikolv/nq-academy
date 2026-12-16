// Indicadores de NQ Academy para Quantower. Se calculan y se dibujan dentro de Quantower: los datos no salen de la plataforma.
// Solo lectura: no usan cuentas, posiciones ni órdenes.
// El delta sale del Volume Analysis de Quantower (historial completo). Si el gráfico no lo tiene cargado,
// se usa lo acumulado en vivo desde que se cargó el indicador y las velas anteriores quedan vacías.
using System;
using System.Collections.Generic;
using System.Drawing;
using TradingPlatform.BusinessLayer;

namespace NqAcademy
{
    public abstract class NqaFlujo : Indicator, IVolumeAnalysisIndicator
    {
        protected const int Relleno = 1500; // velas hacia atrás que se recalculan al llegar el Volume Analysis
        readonly Dictionary<DateTime, double[]> velas = new Dictionary<DateTime, double[]>(); // respaldo en vivo: inicio de vela → [compras, ventas, sin lado]
        Symbol sym;

        public bool IsRequirePriceLevelsCalculation { get { return false; } }
        public void VolumeAnalysisData_Loaded() { for (int o = Math.Min(Count, Relleno) - 1; o >= 0; o--) Calc(o); } // de la más antigua a la más nueva
        protected override void OnInit() { sym = Symbol; if (sym != null) sym.NewLast += AlOperar; }
        protected override void OnClear() { if (sym != null) sym.NewLast -= AlOperar; sym = null; lock (velas) velas.Clear(); }
        protected override void OnUpdate(UpdateArgs args) { if (Count > 0) Calc(0); }
        protected abstract void Calc(int o);

        void AlOperar(Symbol s, Last x)
        {
            if (HistoricalData == null || Count == 0) return;
            DateTime t = Time(0); double[] v;
            lock (velas) { if (!velas.TryGetValue(t, out v)) velas[t] = v = new double[3]; }
            if (x.AggressorFlag == AggressorFlag.Buy) v[0] += x.Size; else if (x.AggressorFlag == AggressorFlag.Sell) v[1] += x.Size; else v[2] += x.Size;
        }
        // Delta de la vela con desplazamiento «o», o NaN si no hay dato.
        protected double Delta(int o)
        {
            var va = HistoricalData[o, SeekOriginHistory.End].VolumeAnalysisData;
            if (va != null && va.Total != null) return va.Total.Delta;
            double[] v; lock (velas) return velas.TryGetValue(Time(o), out v) ? v[0] - v[1] : double.NaN;
        }
        // % del volumen de la vela sin lado agresor conocido.
        protected double SinLado(int o)
        {
            var va = HistoricalData[o, SeekOriginHistory.End].VolumeAnalysisData;
            if (va != null && va.Total != null) return va.Total.Volume > 0 ? 100.0 * Math.Max(0, va.Total.Volume - va.Total.BuyVolume - va.Total.SellVolume) / va.Total.Volume : double.NaN;
            double[] v; lock (velas) return velas.TryGetValue(Time(o), out v) && v[0] + v[1] + v[2] > 0 ? 100.0 * v[2] / (v[0] + v[1] + v[2]) : double.NaN;
        }
        protected double SumaDelta(int desde, int hasta) { double s = 0; bool hay = false; for (int o = desde; o >= hasta; o--) { double d = Delta(o); if (!double.IsNaN(d)) { s += d; hay = true; } } return hay ? s : double.NaN; }
    }

    // T06: delta de la vela (compras agresivas − ventas agresivas).
    public class NqaDelta : NqaFlujo
    {
        public NqaDelta() { Name = "NQA · Delta de la vela"; Description = "Compras agresivas menos ventas agresivas de cada vela."; SeparateWindow = true; AddLineSeries("Delta", Color.LimeGreen, 3, LineStyle.Histogramm); AddLineSeries("% sin lado", Color.Gray, 1, LineStyle.Dot); }
        protected override void Calc(int o) { SetValue(Delta(o), 0, o); SetValue(SinLado(o), 1, o); }
    }

    // T08: CVD con reinicio declarado a una hora de Nueva York (por defecto 18:00, apertura de Globex).
    public class NqaCvd : NqaFlujo
    {
        [InputParameter("Reinicio, hora de Nueva York (HHMM)", 0, 0, 2359, 1, 0)]
        public int Reinicio = 1800;
        static readonly TimeZoneInfo NY = TimeZoneInfo.FindSystemTimeZoneById("Eastern Standard Time");
        public NqaCvd() { Name = "NQA · CVD"; Description = "Delta acumulado con reinicio a la hora indicada de Nueva York."; SeparateWindow = true; AddLineSeries("CVD", Color.DeepSkyBlue, 2, LineStyle.Solid); }
        DateTime Sesion(DateTime t) { DateTime ny = TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(t.Kind == DateTimeKind.Local ? t.ToUniversalTime() : t, DateTimeKind.Utc), NY), corte = ny.Date.AddHours(Reinicio / 100).AddMinutes(Reinicio % 100); return ny >= corte ? corte : corte.AddDays(-1); }
        protected override void Calc(int o)
        {
            double d = Delta(o), prev = o + 1 < Count && Sesion(Time(o + 1)) == Sesion(Time(o)) ? GetValue(o + 1, 0) : double.NaN; // la vela anterior ya trae el acumulado de su sesión
            SetValue(double.IsNaN(d) ? prev : double.IsNaN(prev) ? d : prev + d, 0, o);
        }
    }

    // QT01: Delta Flow = delta de la vela × rango de la vela (contratos·puntos). Coincide con la definición publicada por Quantower.
    public class NqaDeltaFlow : NqaFlujo
    {
        public NqaDeltaFlow() { Name = "NQA · Delta Flow (QT01)"; Description = "Delta de la vela por su rango (máximo − mínimo)."; SeparateWindow = true; AddLineSeries("Delta Flow", Color.Orange, 3, LineStyle.Histogramm); }
        protected override void Calc(int o) { double d = Delta(o); SetValue(double.IsNaN(d) ? double.NaN : d * (High(o) - Low(o)), 0, o); }
    }

    // QT02 (regla propia) y QT03: delta desde el último pivote CONFIRMADO, y delta desde el máximo y desde el mínimo de las últimas «Ventana» velas.
    // Pivote: máximo o mínimo con N velas a cada lado; se conoce N velas después y nunca se usa antes.
    public class NqaRotacion : NqaFlujo
    {
        [InputParameter("Velas a cada lado del pivote", 0, 1, 20, 1, 0)]
        public int N = 3;
        [InputParameter("Ventana para máximo y mínimo (velas)", 1, 10, 1000, 1, 0)]
        public int Ventana = 100;
        public NqaRotacion() { Name = "NQA · Rotación y COT High/Low"; Description = "QT02: delta desde el último pivote confirmado. QT03: delta desde el máximo y desde el mínimo de la ventana. No es el COT de la CFTC."; SeparateWindow = true; AddLineSeries("Desde pivote (QT02)", Color.Violet, 2, LineStyle.Solid); AddLineSeries("Desde el máximo (QT03)", Color.IndianRed, 1, LineStyle.Solid); AddLineSeries("Desde el mínimo (QT03)", Color.MediumSeaGreen, 1, LineStyle.Solid); }
        bool Pivote(int p, bool alto) { for (int k = 1; k <= N; k++) { if (alto ? High(p - k) >= High(p) || High(p + k) >= High(p) : Low(p - k) <= Low(p) || Low(p + k) <= Low(p)) return false; } return true; }
        protected override void Calc(int o)
        {
            int fin = Math.Min(Count - 1, o + Ventana);
            int piv = -1; for (int p = o + N; p <= fin - N; p++) if (Pivote(p, true) || Pivote(p, false)) { piv = p; break; } // el más reciente ya confirmado en la vela «o»
            SetValue(piv >= 0 ? SumaDelta(piv, o) : double.NaN, 0, o);
            int oh = o, ol = o; for (int p = o; p <= fin; p++) { if (High(p) > High(oh)) oh = p; if (Low(p) < Low(ol)) ol = p; }
            SetValue(SumaDelta(oh, o), 1, o); SetValue(SumaDelta(ol, o), 2, o);
        }
    }

    // B09: microprice de nivel 1 = (ask × tamaño bid + bid × tamaño ask) / (tamaño bid + tamaño ask). Se dibuja sobre el precio; solo existe en vivo.
    public class NqaMicroprice : Indicator
    {
        public NqaMicroprice() { Name = "NQA · Microprice L1"; Description = "Precio medio ponderado por los tamaños del mejor bid y ask. No predice dirección."; SeparateWindow = false; AddLineSeries("Microprice", Color.Gold, 1, LineStyle.Solid); }
        protected override void OnUpdate(UpdateArgs args)
        {
            Symbol s = Symbol; if (s == null) return; double b = s.Bid, a = s.Ask, qb = s.BidSize, qa = s.AskSize;
            if (args.Reason == UpdateReason.HistoricalBar || !(b > 0 && a > b && qb + qa > 0)) { SetValue(double.NaN, 0); return; }
            SetValue((a * qb + b * qa) / (qb + qa), 0);
        }
    }

    static class Ny
    {
        static readonly TimeZoneInfo Zona = TimeZoneInfo.FindSystemTimeZoneById("Eastern Standard Time");
        public static DateTime De(DateTime t) { return TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(t.Kind == DateTimeKind.Local ? t.ToUniversalTime() : t, DateTimeKind.Utc), Zona); }
    }

    // Sesiones y niveles clave: máximo y mínimo de Asia, Londres y Nueva York (hora de Nueva York), y máximo y mínimo de la sesión de NY anterior.
    // Cada línea se queda en el nivel de la última sesión hasta que empieza la siguiente. Solo describe niveles; no es una señal.
    public class NqaSesiones : Indicator
    {
        [InputParameter("Asia: inicio (HHMM, Nueva York)", 0, 0, 2359, 1, 0)] public int AsiaIni = 1800;
        [InputParameter("Asia: fin (HHMM)", 1, 0, 2359, 1, 0)] public int AsiaFin = 300;
        [InputParameter("Londres: inicio (HHMM)", 2, 0, 2359, 1, 0)] public int LonIni = 300;
        [InputParameter("Londres: fin (HHMM)", 3, 0, 2359, 1, 0)] public int LonFin = 930;
        [InputParameter("Nueva York: inicio (HHMM)", 4, 0, 2359, 1, 0)] public int NyIni = 930;
        [InputParameter("Nueva York: fin (HHMM)", 5, 0, 2359, 1, 0)] public int NyFin = 1600;
        readonly DateTime[] id = new DateTime[3]; readonly double[] hi = new double[3], lo = new double[3]; double pH = double.NaN, pL = double.NaN;
        public NqaSesiones()
        {
            Name = "NQA · Sesiones y niveles clave"; Description = "Máximo y mínimo de Asia, Londres y Nueva York, y de la sesión de NY anterior. Horas de Nueva York."; SeparateWindow = false;
            AddLineSeries("Asia máx", Color.MediumPurple, 1, LineStyle.Solid); AddLineSeries("Asia mín", Color.MediumPurple, 1, LineStyle.Solid);
            AddLineSeries("Londres máx", Color.DarkOrange, 1, LineStyle.Solid); AddLineSeries("Londres mín", Color.DarkOrange, 1, LineStyle.Solid);
            AddLineSeries("NY máx", Color.DodgerBlue, 1, LineStyle.Solid); AddLineSeries("NY mín", Color.DodgerBlue, 1, LineStyle.Solid);
            AddLineSeries("NY anterior máx", Color.Gray, 1, LineStyle.Dash); AddLineSeries("NY anterior mín", Color.Gray, 1, LineStyle.Dash);
        }
        protected override void OnInit() { for (int k = 0; k < 3; k++) { id[k] = DateTime.MinValue; hi[k] = lo[k] = double.NaN; } pH = pL = double.NaN; }
        // Fecha de inicio de la sesión que contiene «t», o MinValue si está fuera. Admite sesiones que cruzan la medianoche.
        static DateTime Dentro(DateTime t, int ini, int fin) { int m = t.Hour * 100 + t.Minute; if (ini < fin) return m >= ini && m < fin ? t.Date : DateTime.MinValue; return m >= ini ? t.Date : m < fin ? t.Date.AddDays(-1) : DateTime.MinValue; }
        protected override void OnUpdate(UpdateArgs args)
        {
            if (Count == 0) return; DateTime t = Ny.De(Time(0)); int[] ini = { AsiaIni, LonIni, NyIni }, fin = { AsiaFin, LonFin, NyFin };
            for (int k = 0; k < 3; k++)
            {
                DateTime d = Dentro(t, ini[k], fin[k]);
                if (d != DateTime.MinValue)
                {
                    if (d != id[k]) { if (k == 2) { pH = hi[2]; pL = lo[2]; } id[k] = d; hi[k] = High(0); lo[k] = Low(0); }
                    else { hi[k] = Math.Max(hi[k], High(0)); lo[k] = Math.Min(lo[k], Low(0)); }
                }
                SetValue(hi[k], 2 * k); SetValue(lo[k], 2 * k + 1);
            }
            SetValue(pH, 6); SetValue(pL, 7);
        }
    }

    // Big Trades Delta: volumen de las operaciones grandes de compra y de venta agresiva por vela. Solo en vivo: cuenta desde que se carga.
    public class NqaBigTrades : Indicator
    {
        [InputParameter("Tamaño mínimo (contratos). 0 = automático: NQ 20, MNQ 200, ES 50, MES 500", 0, 0, 100000, 1, 0)] public int Minimo = 0;
        readonly Dictionary<DateTime, double[]> velas = new Dictionary<DateTime, double[]>(); Symbol sym; double umbral;
        public NqaBigTrades() { Name = "NQA · Big Trades Delta"; Description = "Compras y ventas agresivas de tamaño grande por vela, desde que se carga."; SeparateWindow = true; AddLineSeries("Compras grandes", Color.LimeGreen, 3, LineStyle.Histogramm); AddLineSeries("Ventas grandes", Color.IndianRed, 3, LineStyle.Histogramm); }
        protected override void OnInit()
        {
            sym = Symbol; if (sym == null) return; string n = (sym.Name ?? "").ToUpperInvariant().TrimStart('/'), r = n.StartsWith("MNQ") ? "MNQ" : n.StartsWith("MES") ? "MES" : n.StartsWith("ES") ? "ES" : "NQ";
            umbral = Minimo > 0 ? Minimo : r == "MNQ" ? 200 : r == "ES" ? 50 : r == "MES" ? 500 : 20; sym.NewLast += AlOperar;
        }
        protected override void OnClear() { if (sym != null) sym.NewLast -= AlOperar; sym = null; lock (velas) velas.Clear(); }
        void AlOperar(Symbol s, Last x)
        {
            if (x.Size < umbral || HistoricalData == null || Count == 0) return; double[] v; DateTime t = Time(0);
            lock (velas) { if (!velas.TryGetValue(t, out v)) velas[t] = v = new double[2]; }
            if (x.AggressorFlag == AggressorFlag.Buy) v[0] += x.Size; else if (x.AggressorFlag == AggressorFlag.Sell) v[1] += x.Size;
        }
        protected override void OnUpdate(UpdateArgs args) { if (Count == 0) return; double[] v; lock (velas) { if (!velas.TryGetValue(Time(0), out v)) return; } SetValue(v[0], 0); SetValue(-v[1], 1); }
    }

    // Velocidad de la cinta: número de operaciones por vela y tamaño medio de cada una (Volume Analysis).
    public class NqaCinta : NqaFlujo
    {
        public NqaCinta() { Name = "NQA · Velocidad de la cinta"; Description = "Operaciones por vela y tamaño medio por operación."; SeparateWindow = true; AddLineSeries("Operaciones", Color.SkyBlue, 2, LineStyle.Histogramm); AddLineSeries("Tamaño medio", Color.Gold, 1, LineStyle.Solid); }
        protected override void Calc(int o)
        {
            var va = HistoricalData[o, SeekOriginHistory.End].VolumeAnalysisData; if (va == null || va.Total == null) return;
            SetValue(va.Total.Trades, 0, o); SetValue(va.Total.Trades > 0 ? va.Total.Volume / va.Total.Trades : double.NaN, 1, o);
        }
    }

    // Stop Runs: la vela pasa el máximo (o mínimo) de las velas anteriores por pocos ticks, con volumen, y cierra de vuelta dentro.
    // Describe una barrida ya ocurrida al cerrar la vela; no es una señal.
    public class NqaStopRuns : Indicator
    {
        [InputParameter("Buscar máximos y mínimos de las últimas (velas)", 0, 3, 500, 1, 0)] public int Velas = 20;
        [InputParameter("Penetración mínima (ticks)", 1, 1, 200, 1, 0)] public int MinTicks = 2;
        [InputParameter("Penetración máxima (ticks)", 2, 1, 1000, 1, 0)] public int MaxTicks = 40;
        [InputParameter("Volumen mínimo de la vela (contratos)", 3, 0, 1000000, 1, 0)] public int VolMin = 0;
        public NqaStopRuns() { Name = "NQA · Stop Runs"; Description = "Marca velas que barren un máximo o mínimo reciente y cierran de vuelta dentro."; SeparateWindow = false; AddLineSeries("Barrida arriba", Color.Magenta, 5, LineStyle.Points); AddLineSeries("Barrida abajo", Color.Lime, 5, LineStyle.Points); }
        protected override void OnUpdate(UpdateArgs args)
        {
            if (Count < Velas + 3 || Symbol == null) return; double tick = Symbol.TickSize, mx = double.MinValue, mn = double.MaxValue;
            for (int p = 2; p <= Velas + 1; p++) { mx = Math.Max(mx, High(p)); mn = Math.Min(mn, Low(p)); }
            // Se evalúa la vela ya cerrada (la anterior a la actual): la marca no aparece ni desaparece mientras la vela se forma.
            bool vol = Volume(1) >= VolMin; double a = (High(1) - mx) / tick, b = (mn - Low(1)) / tick;
            SetValue(vol && a >= MinTicks && a <= MaxTicks && Close(1) < mx ? High(1) : double.NaN, 0, 1);
            SetValue(vol && b >= MinTicks && b <= MaxTicks && Close(1) > mn ? Low(1) : double.NaN, 1, 1);
        }
    }
}
