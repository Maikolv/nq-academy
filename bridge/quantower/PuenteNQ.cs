// Complemento de Quantower (Strategy Runner) que lee NQ o ES y lo envía a la terminal de este mismo equipo.
// Solo lectura: no usa cuentas, posiciones ni órdenes.
using System;
using System.Collections.Generic;
using System.Linq;
using TradingPlatform.BusinessLayer;

namespace NqAcademy
{
    public class PuenteNQ : Strategy
    {
        [InputParameter("Instrumento (NQ o ES)", 0)]
        public Symbol Instrumento;
        [InputParameter("Puerto del puente", 1, 1024, 65535, 1, 0)]
        public int Puerto = 8765;

        Envio envio;
        string simbolo;
        volatile bool libroNuevo;

        public PuenteNQ()
        {
            Name = "NQ Academy - Puente (solo lectura)";
            Description = "Envía operaciones y libro a la terminal de este equipo. No envía órdenes.";
        }

        protected override void OnRun()
        {
            // Tras reiniciar Quantower el símbolo guardado no está unido a la conexión nueva (llegaban 0 velas): se pide el vivo.
            if (Instrumento != null) Instrumento = Core.Instance.GetSymbol(Instrumento.CreateInfo()) ?? Instrumento;
            simbolo = Instrumento == null ? null : Envio.Simbolo(Instrumento.Name);
            if (simbolo == null) { Log("Elige NQ o ES (o sus micros) y vuelve a pulsar Run.", StrategyLoggingLevel.Error); Stop(); return; }
            envio = new Envio(Puerto, simbolo, ContratoActual(Instrumento), Historial, LibroActual, m => Log(m), 250);
            Instrumento.NewLast += AlOperar;
            Instrumento.NewLevel2 += AlCambiarLibro; // sin esta suscripción Quantower no pide el libro al proveedor
        }
        protected override void OnStop()
        {
            if (Instrumento != null) { Instrumento.NewLast -= AlOperar; Instrumento.NewLevel2 -= AlCambiarLibro; }
            if (envio != null) { envio.Dispose(); envio = null; }
        }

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
            var salida = new List<string>();
            using (HistoricalData h = Instrumento.GetHistory(Period.MIN1, HistoryType.Last, DateTime.UtcNow.AddHours(-12)))
                for (int i = 0; i < h.Count; i++)
                {
                    var b = h[i, SeekOriginHistory.Begin] as HistoryItemBar;
                    if (b != null && b.Low > 0) salida.Add(Envio.Vela(simbolo, ContratoActual(Instrumento), b.TimeLeft, b.Open, b.High, b.Low, b.Close, b.Volume));
                }
            libroNuevo = true;
            return salida;
        }
        List<string> LibroActual()
        {
            if (!libroNuevo) return null;
            libroNuevo = false;
            DepthOfMarketAggregatedCollections d = Instrumento.DepthOfMarket.GetDepthOfMarketAggregatedCollections(new GetLevel2ItemsParameters { AggregateMethod = AggregateMethod.ByPriceLVL, LevelsCount = 10 });
            if (d == null || d.Bids == null || d.Asks == null) return null;
            return new List<string> { Envio.Libro(simbolo, ContratoActual(Instrumento), DateTime.UtcNow, d.Bids.Take(10).Select(n => new[] { n.Price, n.Size }), d.Asks.Take(10).Select(n => new[] { n.Price, n.Size })) };
        }
    }
}
