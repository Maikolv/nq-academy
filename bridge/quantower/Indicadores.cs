// Indicadores de NQ Academy para Quantower. Se calculan y se dibujan dentro de Quantower: los datos no salen de la plataforma.
// Solo lectura: no usan cuentas, posiciones ni órdenes.
// El delta sale de las operaciones con lado agresor que llegan mientras el indicador está cargado: las velas anteriores quedan vacías
// (sin Volume Analysis no hay delta histórico). Las operaciones sin lado conocido no entran en el delta.
using System;
using System.Collections.Generic;
using System.Drawing;
using TradingPlatform.BusinessLayer;

namespace NqAcademy
{
    // Base común: acumula compras y ventas agresivas por vela, desde que se carga.
    public abstract class NqaFlujo : Indicator
    {
        protected readonly Dictionary<DateTime, double[]> velas = new Dictionary<DateTime, double[]>(); // inicio de vela → [compras, ventas, sin lado]
        Symbol sym;

        protected override void OnInit() { sym = Symbol; if (sym != null) sym.NewLast += AlOperar; }
        protected override void OnClear() { if (sym != null) sym.NewLast -= AlOperar; sym = null; velas.Clear(); }

        void AlOperar(Symbol s, Last x)
        {
            if (HistoricalData == null || Count == 0) return;
            DateTime t = Time(0); double[] v;
            lock (velas) { if (!velas.TryGetValue(t, out v)) velas[t] = v = new double[3]; }
            if (x.AggressorFlag == AggressorFlag.Buy) v[0] += x.Size; else if (x.AggressorFlag == AggressorFlag.Sell) v[1] += x.Size; else v[2] += x.Size;
        }
        // Delta de la vela con desplazamiento «o», o NaN si no se vio en vivo.
        protected double Delta(int o) { double[] v; lock (velas) return velas.TryGetValue(Time(o), out v) ? v[0] - v[1] : double.NaN; }
        protected double SinLado(int o) { double[] v; lock (velas) return velas.TryGetValue(Time(o), out v) && v[0] + v[1] + v[2] > 0 ? 100.0 * v[2] / (v[0] + v[1] + v[2]) : double.NaN; }
    }

    // T06: delta de la vela (compras agresivas − ventas agresivas).
    public class NqaDelta : NqaFlujo
    {
        public NqaDelta() { Name = "NQA · Delta de la vela"; Description = "Compras agresivas menos ventas agresivas, desde que se carga."; SeparateWindow = true; AddLineSeries("Delta", Color.LimeGreen, 3, LineStyle.Histogramm); AddLineSeries("% sin lado", Color.Gray, 1, LineStyle.Dot); }
        protected override void OnUpdate(UpdateArgs args) { SetValue(Delta(0), 0); SetValue(SinLado(0), 1); }
    }

    // T08: CVD con reinicio declarado a una hora de Nueva York (por defecto 18:00, apertura de Globex).
    public class NqaCvd : NqaFlujo
    {
        [InputParameter("Reinicio, hora de Nueva York (HHMM)", 0, 0, 2359, 1, 0)]
        public int Reinicio = 1800;
        static readonly TimeZoneInfo NY = TimeZoneInfo.FindSystemTimeZoneById("Eastern Standard Time");
        public NqaCvd() { Name = "NQA · CVD"; Description = "Delta acumulado con reinicio a la hora indicada de Nueva York."; SeparateWindow = true; AddLineSeries("CVD", Color.DeepSkyBlue, 2, LineStyle.Solid); }
        DateTime Sesion(DateTime utc) { DateTime ny = TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), NY), corte = ny.Date.AddHours(Reinicio / 100).AddMinutes(Reinicio % 100); return ny >= corte ? corte : corte.AddDays(-1); }
        protected override void OnUpdate(UpdateArgs args)
        {
            double cum = 0; bool alguna = false; DateTime s = Sesion(Time(0));
            for (int o = Count - 1; o >= 0; o--) { if (Sesion(Time(o)) != s) continue; double d = Delta(o); if (!double.IsNaN(d)) { cum += d; alguna = true; } }
            SetValue(alguna ? cum : double.NaN, 0);
        }
    }

    // QT01: Delta Flow = delta de la vela × rango de la vela (contratos·puntos). Coincide con la definición publicada por Quantower.
    public class NqaDeltaFlow : NqaFlujo
    {
        public NqaDeltaFlow() { Name = "NQA · Delta Flow (QT01)"; Description = "Delta de la vela por su rango (máximo − mínimo)."; SeparateWindow = true; AddLineSeries("Delta Flow", Color.Orange, 3, LineStyle.Histogramm); }
        protected override void OnUpdate(UpdateArgs args) { double d = Delta(0); SetValue(double.IsNaN(d) ? double.NaN : d * (High(0) - Low(0)), 0); }
    }

    // QT02 (regla propia) y QT03: delta desde el último pivote CONFIRMADO, y delta desde el máximo y desde el mínimo de la sesión cargada.
    // Pivote: máximo o mínimo con N velas a cada lado; se conoce N velas después y nunca se usa antes.
    public class NqaRotacion : NqaFlujo
    {
        [InputParameter("Velas a cada lado del pivote", 0, 1, 20, 1, 0)]
        public int N = 3;
        public NqaRotacion() { Name = "NQA · Rotación y COT High/Low"; Description = "QT02: delta desde el último pivote confirmado. QT03: delta desde el máximo y desde el mínimo. No es el COT de la CFTC."; SeparateWindow = true; AddLineSeries("Desde pivote (QT02)", Color.Violet, 2, LineStyle.Solid); AddLineSeries("Desde el máximo (QT03)", Color.IndianRed, 1, LineStyle.Solid); AddLineSeries("Desde el mínimo (QT03)", Color.MediumSeaGreen, 1, LineStyle.Solid); }
        bool Pivote(int o, bool alto) { for (int k = 1; k <= N; k++) { if (alto ? High(o - k) >= High(o) || High(o + k) >= High(o) : Low(o - k) <= Low(o) || Low(o + k) <= Low(o)) return false; } return true; }
        protected override void OnUpdate(UpdateArgs args)
        {
            if (Count < 2 * N + 2) return;
            int piv = -1; for (int o = N; o < Count - N; o++) if (Pivote(o, true) || Pivote(o, false)) { piv = o; break; } // el más reciente ya confirmado (o ≥ N)
            double s = 0; bool hay = false; if (piv >= 0) for (int o = piv; o >= 0; o--) { double d = Delta(o); if (!double.IsNaN(d)) { s += d; hay = true; } }
            SetValue(hay ? s : double.NaN, 0);
            int oh = 0, ol = 0; for (int o = 0; o < Count; o++) { if (High(o) > High(oh)) oh = o; if (Low(o) < Low(ol)) ol = o; }
            double sh = 0, sl = 0; bool hh = false, hl = false;
            for (int o = oh - 1; o >= 0; o--) { double d = Delta(o); if (!double.IsNaN(d)) { sh += d; hh = true; } }
            for (int o = ol - 1; o >= 0; o--) { double d = Delta(o); if (!double.IsNaN(d)) { sl += d; hl = true; } }
            SetValue(hh ? sh : oh == 0 ? 0 : double.NaN, 1); SetValue(hl ? sl : ol == 0 ? 0 : double.NaN, 2);
        }
    }

    // B09: microprice de nivel 1 = (ask × tamaño bid + bid × tamaño ask) / (tamaño bid + tamaño ask). Se dibuja sobre el precio.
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
