// Indicador de Quantower que hace lo mismo que la estrategia «NQ Academy - Puente (solo lectura)», pero arranca solo:
// un indicador guardado en el gráfico se carga cada vez que abres Quantower, sin pulsar Run.
// Solo lectura: no usa cuentas, posiciones ni órdenes. El destino es siempre este equipo (127.0.0.1).
using System;
using System.Collections.Generic;
using System.Linq;
using TradingPlatform.BusinessLayer;

namespace NqAcademy
{
    public class NqaPuente : Indicator
    {
        [InputParameter("Puerto del puente", 0, 1024, 65535, 1, 0)]
        public int Puerto = 8765;

        Envio envio;
        Symbol sym;
        string simbolo;
        volatile bool libroNuevo;

        public NqaPuente() { Name = "NQA · Puente a la terminal (solo lectura)"; Description = "Envía operaciones y libro del gráfico a la terminal de este equipo. Arranca solo con el gráfico. No envía nada a los mercados."; SeparateWindow = false; }

        protected override void OnInit()
        {
            sym = Symbol; simbolo = sym == null ? null : Envio.Simbolo(sym.Name);
            if (simbolo == null) { sym = null; return; } // gráfico de otro instrumento: no hace nada
            envio = new Envio(Puerto, simbolo, ContratoActual(sym), Historial, LibroActual, m => { }, 250);
            sym.NewLast += AlOperar;
            sym.NewLevel2 += AlCambiarLibro; // sin esta suscripción Quantower no pide el libro al proveedor
        }
        protected override void OnClear()
        {
            if (sym != null) { sym.NewLast -= AlOperar; sym.NewLevel2 -= AlCambiarLibro; }
            if (envio != null) { envio.Dispose(); envio = null; }
            sym = null;
        }
        protected override void OnUpdate(UpdateArgs args) { }

        string ContratoActual(Symbol s) { return s == null ? simbolo : Envio.ContratoReal(simbolo, s.Name, s.Id, s.Description); }
        void AlOperar(Symbol s, Last x)
        {
            Envio e = envio; if (e == null) return;
            if (x.AggressorFlag == AggressorFlag.Buy) e.Operacion(x.Time, x.Price, x.Size, 'B', ContratoActual(s));
            else if (x.AggressorFlag == AggressorFlag.Sell) e.Operacion(x.Time, x.Price, x.Size, 'A', ContratoActual(s)); // sin lado conocido no se inventa
        }
        void AlCambiarLibro(Symbol s, Level2Quote n, DOMQuote d) { libroNuevo = true; }

        List<string> Historial()
        {
            var salida = new List<string>(); Symbol y = sym; if (y == null) return salida;
            using (HistoricalData h = y.GetHistory(Period.MIN1, HistoryType.Last, DateTime.UtcNow.AddHours(-12)))
                for (int i = 0; i < h.Count; i++)
                {
                    var b = h[i, SeekOriginHistory.Begin] as HistoryItemBar;
                    if (b != null && b.Low > 0) salida.Add(Envio.Vela(simbolo, ContratoActual(y), b.TimeLeft, b.Open, b.High, b.Low, b.Close, b.Volume));
                }
            libroNuevo = true;
            return salida;
        }
        List<string> LibroActual()
        {
            Symbol y = sym; if (!libroNuevo || y == null) return null;
            libroNuevo = false;
            DepthOfMarketAggregatedCollections d = y.DepthOfMarket.GetDepthOfMarketAggregatedCollections(new GetLevel2ItemsParameters { AggregateMethod = AggregateMethod.ByPriceLVL, LevelsCount = 10 });
            if (d == null || d.Bids == null || d.Asks == null) return null;
            return new List<string> { Envio.Libro(simbolo, ContratoActual(y), DateTime.UtcNow, d.Bids.Take(10).Select(n => new[] { n.Price, n.Size }), d.Asks.Take(10).Select(n => new[] { n.Price, n.Size })) };
        }
    }
}
