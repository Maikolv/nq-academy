using System; using System.Collections.Generic; using NqAcademy;
public static class Q {
  static void Es(object a, object b, string que) { if (!a.Equals(b)) throw new Exception(que + ": " + a + " en vez de " + b); }
  static Nivel N(string n, decimal p) { return new Nivel { Nombre = n, Precio = p }; }
  public static string Probar() {
    var n = new List<Nivel> { N("PDH", 27100.10m), N("PDL", 27000), N("VWAP", 27015) }; var r = new ReglasOrden();
    Orden o = Ordenes.Preparar(true, "MNQ", 27010, n, r);
    Es(o.Entrada, 27000m, "entrada"); Es(o.SL, 26980m, "stop"); Es(o.TP, 27040m, "objetivo"); Es(o.Contratos, 2, "contratos"); Es(o.Pierde, 84m, "pierde"); Es(o.Gana, 156m, "gana"); Es(o.Estorbo, "VWAP", "estorbo"); Es(o.Motivo == null, true, "motivo");
    o = Ordenes.Preparar(false, "MNQ", 27050, n, r); Es(o.Entrada, 27100m, "entrada al tick"); Es(o.SL, 27120m, "stop corto"); Es(o.TP, 27060m, "objetivo corto"); Es(o.Estorbo == null, true, "sin estorbo");
    Es(Ordenes.Preparar(true, "NQ", 27010, n, r).Contratos, 0, "NQ no cabe"); Es(Ordenes.Preparar(true, "ES", 27010, n, r).Contratos, 0, "ES no");
    r.PerdidaHoy = 150; Es(Ordenes.Preparar(true, "MNQ", 27010, n, r).Contratos, 1, "queda para uno");
    r.PerdidaHoy = 160; o = Ordenes.Preparar(true, "MNQ", 27010, n, r); Es(o.Contratos, 0, "límite del día"); Es(o.Motivo.Contains("límite"), true, "lo dice");
    r.PerdidaHoy = 0; r.Riesgo = 1000; r.StopPts = 5; Es(Ordenes.Preparar(true, "MNQ", 27010, n, r).Contratos, 3, "nunca más de 3");
    r.StopPts = 0; Es(Ordenes.Preparar(true, "MNQ", 27010, n, r).Contratos, 0, "ajuste malo"); r.StopPts = 20; r.Riesgo = 100;
    Es(Ordenes.Preparar(true, "MNQ", 26000, n, r).Motivo, "sin nivel de ese lado", "sin nivel");
    return "BIEN";
  }
}
