// Lee calls y puts del vencimiento más cercano con la API de indicadores de ATAS. No usa cuentas ni órdenes.
// Deja un resumen en C:\datos-locales\opciones.json para el tablero; nunca sale al repositorio.
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using ATAS.Indicators;
using OFT.Rendering.Context;
using OFT.Rendering.Tools;

namespace NqAcademy
{
    [DisplayName("NQA · Calls y puts")]
    public class NqaOpciones : Indicator
    {
        const string Carpeta = @"C:\datos-locales"; const decimal Ancho = 500, Paso = 25; // shortcut: 500 puntos a cada lado cada 25; ampliar si el máximo cae en el borde
        sealed class Una { public decimal Strike; public bool Call; public IOptionQuoteSubscription Sub; }
        readonly CancellationTokenSource fin = new CancellationTokenSource(); readonly RenderFont letra = new RenderFont("Arial", 9); readonly object candado = new object();
        List<Una> lista = new List<Una>(); DateTime vence, revisado = DateTime.MinValue, pedido = DateTime.MinValue; decimal centro, precio; int ocupado; volatile string estado = "NQA Opciones: esperando datos";

        public NqaOpciones() : base(true)
        {
            DenyToChangePanel = true; EnableCustomDrawing = true; SubscribeToDrawingEvents(DrawingLayouts.Final);
            var s = (ValueDataSeries)DataSeries[0]; s.IsHidden = true; s.VisualType = VisualMode.Hide; s.ScaleIt = false;
        }
        protected override void OnCalculate(int bar, decimal value) { }
        protected override void OnNewTrade(MarketDataArg t)
        {
            if (t.Price <= 0) return; precio = t.Price; DateTime ya = DateTime.UtcNow; if ((ya - revisado).TotalSeconds < 30) return; revisado = ya;
            bool hay; lock (candado) hay = lista.Count > 0;
            if ((!hay || Math.Abs(precio - centro) > Ancho / 2 || Vencida(vence, ya)) && (ya - pedido).TotalMinutes >= 5 && Interlocked.Exchange(ref ocupado, 1) == 0) { pedido = ya; Pedir(precio); }
            else if (hay) Guardar(ya);
        }
        // El vencimiento del día deja de servir a las 16:00 de Nueva York (15:00 de México en invierno).
        static bool Vencida(DateTime v, DateTime utc) { return utc > Niveles.UtcNy(v.Date, 960); }

        async void Pedir(decimal p)
        {
            var nuevas = new List<Una>();
            try
            {
                var o = OptionsDataProvider; if (o == null || !o.IsAvailable) { estado = "NQA Opciones: la conexión no da opciones"; return; }
                var series = await o.GetOptionSeriesAsync(fin.Token); var s = series.Where(x => !Vencida(x.get_Expiration(), DateTime.UtcNow)).OrderBy(x => x.get_Expiration()).FirstOrDefault(); if (s == null) { estado = "NQA Opciones: sin vencimientos"; return; }
                foreach (var x in await o.GetOptionsAsync(s, fin.Token))
                {
                    if (!x.StrikePrice.HasValue || !x.OptionType.HasValue || Math.Abs(x.StrikePrice.Value - p) > Ancho || x.StrikePrice.Value % Paso != 0) continue;
                    var q = o.SubscribeToOption(x); if (q != null) nuevas.Add(new Una { Strike = x.StrikePrice.Value, Call = x.OptionType.Value.ToString() == "Call", Sub = q });
                }
                if (fin.IsCancellationRequested) return; List<Una> viejas; lock (candado) { viejas = lista; lista = nuevas; vence = s.get_Expiration(); centro = p; nuevas = viejas; }
                estado = "NQA Opciones: recibiendo";
            }
            catch (OperationCanceledException) { }
            catch (Exception e) { estado = "NQA Opciones: " + e.GetType().Name; }
            finally { Soltar(nuevas); Interlocked.Exchange(ref ocupado, 0); }
        }
        static void Soltar(List<Una> l) { foreach (Una u in l) { var d = u.Sub as IDisposable; if (d != null) try { d.Dispose(); } catch (Exception) { } } }

        void Guardar(DateTime ya)
        {
            decimal cv = 0, pv = 0, co = 0, po = 0, mc = 0, mco = 0, mp = 0, mpo = 0; int con = 0; List<Una> l; DateTime v; lock (candado) { l = lista; v = vence; }
            foreach (Una u in l)
            {
                var s = u.Sub.Summary; decimal vol = s == null ? 0 : s.CurrentDayTotalVolume ?? 0, oi = (s == null ? null : s.OpenInterest) ?? u.Sub.Option.OpenInterest ?? 0; if (vol > 0 || oi > 0) con++;
                if (u.Call) { cv += vol; co += oi; if (u.Strike >= precio && oi > mco) { mc = u.Strike; mco = oi; } } else { pv += vol; po += oi; if (u.Strike <= precio && oi > mpo) { mp = u.Strike; mpo = oi; } }
            }
            estado = "NQA Opciones: " + con + " de " + l.Count + " con datos"; if (con == 0) return;
            Func<decimal, string> n = d => d.ToString(CultureInfo.InvariantCulture); long ms = (long)(ya - new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc)).TotalMilliseconds;
            string j = "{\"t\":" + ms + ",\"vence\":\"" + v.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) + "\",\"precio\":" + n(precio) + ",\"callVol\":" + n(cv) + ",\"putVol\":" + n(pv) + ",\"callOI\":" + n(co) + ",\"putOI\":" + n(po) + ",\"muroCall\":" + n(mc) + ",\"muroCallOI\":" + n(mco) + ",\"muroPut\":" + n(mp) + ",\"muroPutOI\":" + n(mpo) + ",\"leidas\":" + con + ",\"pedidas\":" + l.Count + "}";
            try { if (Directory.Exists(Carpeta)) File.WriteAllText(Path.Combine(Carpeta, "opciones.json"), j); } catch (IOException) { } catch (UnauthorizedAccessException) { }
        }
        protected override void OnRender(RenderContext g, DrawingLayouts capa) { if (Container != null) g.DrawString(estado, letra, Color.FromArgb(255, 158, 27), Container.Region.Left + 8, Container.Region.Bottom - 20); }
        protected override void OnDispose() { fin.Cancel(); List<Una> l; lock (candado) { l = lista; lista = new List<Una>(); } Soltar(l); base.OnDispose(); }
    }
}
