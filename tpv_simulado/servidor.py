"""API REST de mentira con la misma forma que la de un TPV real.

GET /tabs?startDate=2026-12-01&endDate=2026-12-08&limit=100&offset=0   ids de las comandas
GET /tabs/{id}                                                         una comanda completa
"""

import json
from datetime import date, datetime, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from tpv_simulado.comandas import comandas_del_dia

TOKEN = "token-de-prueba"
LIMITE_MAXIMO = 100


class ManejadorTPV(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    wbufsize = -1  # cabeceras y cuerpo salen juntos

    def do_GET(self):
        if self.headers.get("Authorization") != f"Bearer {TOKEN}":
            return self.responder(401, {"error": "token no válido"})
        url = urlparse(self.path)
        try:
            if url.path == "/tabs":
                return self.responder(200, self.listar(parse_qs(url.query)))
            if url.path.startswith("/tabs/"):
                return self.responder(200, self.buscar(url.path.removeprefix("/tabs/")))
        except (KeyError, ValueError):
            return self.responder(400, {"error": "parámetros no válidos"})
        except LookupError:
            pass
        self.responder(404, {"error": "no existe"})

    def listar(self, parametros: dict) -> list[dict]:
        dia, fin = (date.fromisoformat(parametros[p][0]) for p in ("startDate", "endDate"))
        limite = min(int(parametros["limit"][0]), LIMITE_MAXIMO)
        inicio = int(parametros["offset"][0])
        ids = []
        while dia < fin:
            ids += [{"id": comanda["id"]} for comanda in comandas_del_dia(dia)]
            dia += timedelta(days=1)
        return ids[inicio:inicio + limite]

    def buscar(self, identificador: str) -> dict:
        dia = datetime.strptime(identificador.split("-")[0], "%Y%m%d").date()
        for comanda in comandas_del_dia(dia):
            if comanda["id"] == identificador:
                return comanda
        raise LookupError(identificador)

    def responder(self, estado: int, datos):
        cuerpo = json.dumps(datos).encode()
        self.send_response(estado)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.end_headers()
        self.wfile.write(cuerpo)

    def log_message(self, *args):
        pass


def crear_servidor(puerto: int = 0) -> ThreadingHTTPServer:
    """Con puerto 0, el sistema elige uno libre."""
    servidor = ThreadingHTTPServer(("127.0.0.1", puerto), ManejadorTPV)
    servidor.daemon_threads = True
    return servidor
