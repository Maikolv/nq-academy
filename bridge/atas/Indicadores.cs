// Indicadores de NQ Academy para ATAS X. Solo lectura: no usan cuentas, posiciones ni órdenes.
// Solo «NQA · Puente» envía datos, y siempre a este equipo (127.0.0.1).
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Drawing;
using System.Linq;
using ATAS.Indicators;
using OFT.Rendering.Context;
using OFT.Rendering.Tools;

namespace NqAcademy
{
    // Zonas de Asia, Londres y Nueva York, y los mismos niveles que la extensión dibuja en Tradesea. Se recalculan solos.
    [DisplayName("NQA · Zonas y niveles automáticos")]
    public class NqaZonas : Indicator
    {
        sealed class Zona { public int S, Desde, Hasta; public DateTime Dia; public decimal H, L; }
        static readonly Color[] Colores = { Color.FromArgb(38, 166, 154), Color.FromArgb(94, 53, 177), Color.FromArgb(30, 136, 229) };
        static readonly string[] Nombres = { "Asia", "Londres", "NY" };
        readonly RenderFont letra = new RenderFont("Arial", 9);
        volatile List<Nivel> niveles = new List<Nivel>(); volatile List<Zona> zonas = new List<Zona>(); volatile string aviso = "";
        int ultima = -1; DateTime revisado = DateTime.MinValue; readonly Avisos avisos = new Avisos(); bool alarmas; decimal cerca = 5;
        bool verZonas = true, verNiveles = true; int dias = 3;

        [DisplayName("Ver zonas de sesión")] public bool VerZonas { get { return verZonas; } set { verZonas = value; RedrawChart(null); } }
        [DisplayName("Ver niveles")] public bool VerNiveles { get { return verNiveles; } set { verNiveles = value; RedrawChart(null); } }
        [DisplayName("Días de zonas")] public int Dias { get { return dias; } set { dias = Math.Max(1, Math.Min(20, value)); ultima = -1; RecalculateValues(); } }

        [DisplayName("Alarmas en niveles y sesiones")] public bool Alarmas { get { return alarmas; } set { alarmas = value; } }
        [DisplayName("Avisar a esta distancia (puntos)")] public decimal Cerca { get { return cerca; } set { cerca = Math.Max(0.25m, Math.Min(100, value)); } }

        public NqaZonas() : base(true)
        {
            DenyToChangePanel = true; EnableCustomDrawing = true; DrawAbovePrice = false; SubscribeToDrawingEvents(DrawingLayouts.Final);
            var s = (ValueDataSeries)DataSeries[0]; s.IsHidden = true; s.VisualType = VisualMode.Hide; s.ScaleIt = false;
        }
        protected override void OnRecalculate() { ultima = -1; }
        protected override void OnCalculate(int bar, decimal value) { if (bar == CurrentBar - 1 && (bar != ultima || DateTime.UtcNow - revisado > TimeSpan.FromSeconds(15))) Preparar(bar); }

        protected override void OnNewTrade(MarketDataArg t)
        {
            DateTime ahora = DateTime.UtcNow; if (!alarmas || Math.Abs((ahora - DateTime.SpecifyKind(t.Time, DateTimeKind.Utc)).TotalSeconds) > 60) return; // el historial no suena
            Sonar(avisos.Nivel(ahora, t.Price, niveles, cerca), "alert1");
        }
        // Reloj del equipo: antes de abrir Asia no entran operaciones y el reloj de ATAS va con la hora del mercado.
        System.Threading.Timer reloj;
        protected override void OnInitialize() { base.OnInitialize(); reloj = new System.Threading.Timer(x => { try { if (alarmas) Sonar(avisos.Hora(DateTime.UtcNow), "alert3"); } catch (Exception e) { Compartido.UltimoAviso = "error: " + e.Message; } }, null, 20000, 20000); }
        protected override void OnDispose() { if (reloj != null) reloj.Dispose(); base.OnDispose(); }
        void Sonar(string texto, string sonido) { if (texto == null) return; Compartido.UltimoAviso = DateTime.UtcNow.AddHours(-6).ToString("HH:mm") + " " + texto; AddAlert(sonido, "NQA · " + texto); }

        void Preparar(int bar)
        {
            ultima = bar; revisado = DateTime.UtcNow; int desde = Math.Max(1, bar - 300); double tf = double.MaxValue;
            for (int i = desde; i <= bar; i++) tf = Math.Min(tf, (GetCandle(i).Time - GetCandle(i - 1).Time).TotalMinutes);
            // Las ventanas empiezan en múltiplos de 15 minutos: otra duración mezclaría precios de dos sesiones.
            if (tf != 1 && tf != 3 && tf != 5 && tf != 15) { aviso = "NQA: las zonas necesitan un gráfico de 1, 3, 5 o 15 minutos"; niveles = new List<Nivel>(); zonas = new List<Zona>(); return; }
            Contexto c = Niveles.Crear(DateTime.UtcNow); DateTime ini = c == null ? DateTime.MaxValue : c.Ventanas.Min(w => w.Ini);
            var velas = new List<VelaN>(); var z = new List<Zona>(); var vistos = new HashSet<DateTime>();
            for (int i = bar; i >= 0; i--)
            {
                IndicatorCandle k = GetCandle(i); DateTime dia; int s = Niveles.Sesion(k.Time, out dia);
                if (s >= 0 && (vistos.Contains(dia) || vistos.Count < dias))
                {
                    vistos.Add(dia); Zona u = z.Count > 0 ? z[z.Count - 1] : null;
                    if (u == null || u.S != s || u.Dia != dia) z.Add(new Zona { S = s, Dia = dia, Desde = i, Hasta = i, H = k.High, L = k.Low });
                    else { u.Desde = i; u.H = Math.Max(u.H, k.High); u.L = Math.Min(u.L, k.Low); }
                }
                if (k.Time >= ini) { var v = new VelaN { T = k.Time, H = k.High, L = k.Low, C = k.Close }; foreach (PriceVolumeInfo p in k.GetAllPriceLevels()) v.Perfil.Add(new KeyValuePair<decimal, decimal>(p.Price, p.Volume)); velas.Add(v); }
                else if (vistos.Count >= dias && !vistos.Contains(dia)) break;
            }
            velas.Reverse(); niveles = Niveles.Calcular(velas, c, TimeSpan.FromMinutes(tf)); zonas = z; if (InstrumentInfo != null) Compartido.Poner(Envio.Simbolo(InstrumentInfo.Instrument), niveles);
            aviso = c == null ? "NQA: fuera del calendario comprobado" : "";
        }
        static RenderPen Estilo(string n)
        {
            var guion = System.Drawing.Drawing2D.DashStyle.Dash; var punto = System.Drawing.Drawing2D.DashStyle.Dot;
            switch (n)
            {
                case "Pivote": return new RenderPen(Color.FromArgb(213, 0, 249), 3);
                case "VWAP": return new RenderPen(Color.FromArgb(0, 102, 255), 3, punto);
                case "PDH": case "PDL": case "PDC": return new RenderPen(Color.FromArgb(255, 158, 27), 2);
                case "POC": return new RenderPen(Color.FromArgb(171, 71, 188), 1, punto);
                case "R1": case "S1": return new RenderPen(Color.FromArgb(128, 128, 128), 1, guion);
                case "Asia High": return new RenderPen(Color.FromArgb(38, 166, 154), 2);
                case "Asia Low": return new RenderPen(Color.FromArgb(239, 83, 80), 2);
                default: return new RenderPen(n.StartsWith("Londres") ? Color.FromArgb(126, 87, 194) : Color.FromArgb(96, 125, 139), 1);
            }
        }
        protected override void OnRender(RenderContext g, DrawingLayouts capa)
        {
            if (ChartInfo == null || Container == null) return; Rectangle r = Container.Region; var p = ChartInfo.PriceChartContainer;
            if (aviso.Length > 0) g.DrawString(aviso, letra, Color.FromArgb(255, 158, 27), r.Left + 260, r.Top + 8);
            if (verZonas) foreach (Zona z in zonas)
            {
                int x1 = Math.Max(r.Left, p.GetXByBar(z.Desde, true)), x2 = Math.Min(r.Right, p.GetXByBar(z.Hasta + 1, true)); if (x2 <= r.Left || x1 >= r.Right || x2 <= x1) continue;
                int y1 = p.GetYByPrice(z.H, false), y2 = p.GetYByPrice(z.L, false), a = Math.Max(r.Top, y1), b = Math.Min(r.Bottom, y2); if (b <= a) continue; Color q = Colores[z.S];
                g.DrawFillRectangle(new RenderPen(Color.FromArgb(110, q), 1), Color.FromArgb(22, q), new Rectangle(x1, a, x2 - x1, b - a));
                if (y1 - 14 > r.Top) g.DrawString(Nombres[z.S] + " H " + ChartInfo.GetPriceString(z.H), letra, q, x1 + 3, y1 - 14);
                if (y2 + 14 < r.Bottom) g.DrawString("L " + ChartInfo.GetPriceString(z.L), letra, q, x1 + 3, y2 + 2);
            }
            if (!verNiveles) return; int ocupado = int.MinValue;
            foreach (Nivel n in niveles.OrderByDescending(v => v.Precio))
            {
                int y = p.GetYByPrice(n.Precio, false); if (y < r.Top || y > r.Bottom) continue; RenderPen e = Estilo(n.Nombre); g.DrawLine(e, r.Left, y, r.Right, y);
                string t = n.Nombre + " " + n.Precio.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture) + (n.Parcial ? " · parcial" : ""); Size m = g.MeasureString(t, letra);
                int yt = Math.Max(y - m.Height - 1, ocupado); ocupado = yt + m.Height; g.DrawString(t, letra, e.Color, r.Right - m.Width - 6, yt); // las etiquetas no se pisan
            }
        }
    }

    // QT01: Delta Flow = delta de la vela × rango de la vela (contratos·puntos).
    [DisplayName("NQA · Delta Flow (QT01)")]
    public class NqaDeltaFlow : Indicator
    {
        public NqaDeltaFlow() : base(true) { Panel = IndicatorDataProvider.NewPanel; var s = (ValueDataSeries)DataSeries[0]; s.Name = "Delta Flow"; s.VisualType = VisualMode.Histogram; s.Color = Color.Orange; }
        protected override void OnCalculate(int bar, decimal value) { IndicatorCandle c = GetCandle(bar); this[bar] = c.Delta * (c.High - c.Low); }
    }

    // QT02 y QT03: delta desde el último pivote confirmado, y desde el máximo y el mínimo de la ventana.
    [DisplayName("NQA · Rotación y COT High/Low")]
    public class NqaRotacion : Indicator
    {
        int n = 3, ventana = 100; readonly ValueDataSeries alto = new ValueDataSeries("Alto", "Desde el máximo (QT03)"), bajo = new ValueDataSeries("Bajo", "Desde el mínimo (QT03)");
        [DisplayName("Velas a cada lado del pivote")] public int N { get { return n; } set { n = Math.Max(1, Math.Min(20, value)); RecalculateValues(); } }
        [DisplayName("Ventana para máximo y mínimo (velas)")] public int VentanaVelas { get { return ventana; } set { ventana = Math.Max(10, Math.Min(1000, value)); RecalculateValues(); } }
        public NqaRotacion() : base(true) { Panel = IndicatorDataProvider.NewPanel; var s = (ValueDataSeries)DataSeries[0]; s.Name = "Desde pivote (QT02)"; s.Color = Color.Violet; s.Width = 2; alto.Color = Color.IndianRed; bajo.Color = Color.MediumSeaGreen; DataSeries.Add(alto); DataSeries.Add(bajo); }
        bool Pivote(int p, bool a) { for (int k = 1; k <= n; k++) if (a ? GetCandle(p - k).High >= GetCandle(p).High || GetCandle(p + k).High >= GetCandle(p).High : GetCandle(p - k).Low <= GetCandle(p).Low || GetCandle(p + k).Low <= GetCandle(p).Low) return false; return true; }
        decimal Suma(int a, int b) { decimal s = 0; for (int i = a; i <= b; i++) s += GetCandle(i).Delta; return s; }
        protected override void OnCalculate(int bar, decimal value)
        {
            int ini = Math.Max(0, bar - ventana), piv = -1; for (int p = bar - n; p >= ini + n; p--) if (Pivote(p, true) || Pivote(p, false)) { piv = p; break; }
            this[bar] = piv >= 0 ? Suma(piv, bar) : 0; int h = bar, l = bar; for (int p = bar; p >= ini; p--) { if (GetCandle(p).High > GetCandle(h).High) h = p; if (GetCandle(p).Low < GetCandle(l).Low) l = p; }
            alto[bar] = Suma(h, bar); bajo[bar] = Suma(l, bar);
        }
    }

    // Stop Runs: la vela pasa el máximo o mínimo reciente y cierra de vuelta dentro. Describe una barrida ya ocurrida; no es una señal.
    [DisplayName("NQA · Stop Runs")]
    public class NqaStopRuns : Indicator
    {
        int velas = 20, min = 2, max = 40; readonly ValueDataSeries abajo = new ValueDataSeries("Abajo", "Barrida abajo");
        [DisplayName("Buscar en las últimas (velas)")] public int Velas { get { return velas; } set { velas = Math.Max(3, Math.Min(500, value)); RecalculateValues(); } }
        [DisplayName("Penetración mínima (ticks)")] public int MinTicks { get { return min; } set { min = Math.Max(1, value); RecalculateValues(); } }
        [DisplayName("Penetración máxima (ticks)")] public int MaxTicks { get { return max; } set { max = Math.Max(1, value); RecalculateValues(); } }
        public NqaStopRuns() : base(true) { DenyToChangePanel = true; var s = (ValueDataSeries)DataSeries[0]; s.Name = "Barrida arriba"; s.VisualType = VisualMode.Dots; s.Color = Color.Magenta; s.Width = 6; abajo.VisualType = VisualMode.Dots; abajo.Color = Color.Lime; abajo.Width = 6; s.ShowCurrentValue = abajo.ShowCurrentValue = false; DataSeries.Add(abajo); }
        protected override void OnCalculate(int bar, decimal value)
        {
            int i = bar - 1; if (i < velas) return; decimal mx = decimal.MinValue, mn = decimal.MaxValue; for (int p = i - velas; p < i; p++) { mx = Math.Max(mx, GetCandle(p).High); mn = Math.Min(mn, GetCandle(p).Low); } // solo velas cerradas
            IndicatorCandle c = GetCandle(i); decimal t = InstrumentInfo.TickSize, a = (c.High - mx) / t, b = (mn - c.Low) / t;
            this[i] = a >= min && a <= max && c.Close < mx ? c.High : 0; abajo[i] = b >= min && b <= max && c.Close > mn ? c.Low : 0;
        }
    }

    // B09: microprice de nivel 1 = (ask × tamaño bid + bid × tamaño ask) / (tamaño bid + tamaño ask). Solo existe en vivo.
    [DisplayName("NQA · Microprice L1")]
    public class NqaMicroprice : Indicator
    {
        decimal b, a, qb, qa;
        public NqaMicroprice() : base(true) { DenyToChangePanel = true; var s = (ValueDataSeries)DataSeries[0]; s.Name = "Microprice"; s.Color = Color.Gold; s.ScaleIt = false; }
        protected override void OnCalculate(int bar, decimal value) { }
        protected override void OnBestBidAskChanged(MarketDataArg d)
        {
            if (d.DataType == MarketDataType.Bid) { b = d.Price; qb = d.Volume; } else if (d.DataType == MarketDataType.Ask) { a = d.Price; qa = d.Volume; }
            if (CurrentBar > 0 && b > 0 && a > b && qb + qa > 0) this[CurrentBar - 1] = (a * qb + b * qa) / (qb + qa);
        }
    }

    // Lo mismo que «NQA · Puente» en Quantower: operaciones, libro y velas de 1 minuto al puente local. No envía nada a los mercados.
    [DisplayName("NQA · Puente a la terminal (solo lectura)")]
    public class NqaPuente : Indicator
    {
        Envio envio; string raiz, contrato; volatile bool libroNuevo; volatile string estado = "NQA Puente: esperando datos"; int enviadas; readonly RenderFont letra = new RenderFont("Arial", 9);
        public NqaPuente() : base(true)
        {
            DenyToChangePanel = true; EnableCustomDrawing = true; SubscribeToDrawingEvents(DrawingLayouts.Final);
            var s = (ValueDataSeries)DataSeries[0]; s.IsHidden = true; s.VisualType = VisualMode.Hide; s.ScaleIt = false;
        }
        protected override void OnCalculate(int bar, decimal value) { }
        protected override void OnFinishRecalculate()
        {
            if (envio != null || InstrumentInfo == null) return; string n = InstrumentInfo.Instrument; raiz = Envio.Simbolo(n);
            if (raiz == null) { estado = "NQA Puente: instrumento no admitido"; return; }
            contrato = Envio.ContratoReal(raiz, n);
            // Sin vencimiento explícito no se envía: la grabación y los niveles exigen el contrato exacto y aquí no se adivina.
            if (contrato == raiz) { estado = "NQA Puente: usa el contrato con vencimiento (p. ej. " + raiz + "H7)"; return; }
            estado = "NQA Puente: listo · " + contrato; envio = new Envio(8765, raiz, contrato, Historial, Libro, m => { }, 250);
        }
        protected override void OnNewTrade(MarketDataArg t)
        {
            Envio e = envio; if (e == null || t.Volume <= 0) return; char lado = t.Direction == TradeDirection.Buy ? 'B' : t.Direction == TradeDirection.Sell ? 'A' : ' '; if (lado == ' ') return; // sin lado conocido no se inventa
            e.Operacion(DateTime.SpecifyKind(t.Time, DateTimeKind.Utc), (double)t.Price, (double)t.Volume, lado, contrato); if (++enviadas % 50 == 1) estado = "NQA Puente: " + contrato + " · " + enviadas + " operaciones";
        }
        protected override void MarketDepthChanged(MarketDataArg d) { libroNuevo = true; }
        List<string> Historial()
        {
            var s = new List<string>(); int n = CurrentBar; if (n < 3 || (GetCandle(n - 1).Time - GetCandle(n - 2).Time).TotalMinutes != 1 && (GetCandle(n - 2).Time - GetCandle(n - 3).Time).TotalMinutes != 1) return s; // solo un gráfico de 1 minuto
            for (int i = Math.Max(0, n - 720); i < n; i++) { IndicatorCandle c = GetCandle(i); if (c.Low > 0) s.Add(Envio.Vela(raiz, contrato, DateTime.SpecifyKind(c.Time, DateTimeKind.Utc), (double)c.Open, (double)c.High, (double)c.Low, (double)c.Close, (double)c.Volume)); }
            libroNuevo = true; return s;
        }
        List<string> Libro()
        {
            if (!libroNuevo || MarketDepthInfo == null) return null; libroNuevo = false; var d = MarketDepthInfo.GetMarketDepthSnapshot().Where(x => x.Volume > 0).ToList(); if (d.Count == 0) return null;
            Func<MarketDataArg, double[]> f = x => new[] { (double)x.Price, (double)x.Volume };
            return new List<string> { Envio.Libro(raiz, contrato, DateTime.UtcNow, d.Where(x => x.DataType == MarketDataType.Bid).OrderByDescending(x => x.Price).Take(10).Select(f), d.Where(x => x.DataType == MarketDataType.Ask).OrderBy(x => x.Price).Take(10).Select(f)) };
        }
        protected override void OnRender(RenderContext g, DrawingLayouts capa) { if (Container != null) g.DrawString(estado, letra, Color.FromArgb(255, 158, 27), Container.Region.Left + 8, Container.Region.Bottom - 20); }
        protected override void OnDispose() { Envio e = envio; envio = null; if (e != null) e.Dispose(); base.OnDispose(); }
    }
}
