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
}
