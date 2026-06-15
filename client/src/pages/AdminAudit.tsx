import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Shield,
  Users,
  AlertTriangle,
  Globe,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Search,
  Lock,
} from "lucide-react";
import { getLoginUrl } from "@/const";

export default function AdminAudit() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [page, setPage] = useState(1);
  const [filterIp, setFilterIp] = useState("");
  const [filterCity, setFilterCity] = useState("");
  const [filterRisk, setFilterRisk] = useState<string>("");
  const [filterDevice, setFilterDevice] = useState("");

  const isAdmin = user?.role === "admin";

  const stats = trpc.audit.getStats.useQuery(undefined, {
    enabled: isAdmin,
  });

  const logs = trpc.audit.getLogs.useQuery(
    {
      page,
      pageSize: 15,
      filterIp: filterIp || undefined,
      filterCity: filterCity || undefined,
      filterRisk: (filterRisk as "Curioso" | "Anônimo" | "Suspeito") || undefined,
      filterDevice: filterDevice || undefined,
    },
    { enabled: isAdmin }
  );

  const totalPages = Math.ceil((logs.data?.total ?? 0) / 15);

  // Loading state
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background tactical-grid flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="relative w-16 h-16 mx-auto">
            <div className="absolute inset-0 rounded-full border-2 border-primary/30 animate-ping" />
            <div className="absolute inset-2 rounded-full border-2 border-primary animate-spin" />
            <Shield className="absolute inset-4 text-primary" />
          </div>
          <p className="text-muted-foreground font-mono text-sm">Verificando credenciais...</p>
        </div>
      </div>
    );
  }

  // Not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background tactical-grid flex items-center justify-center">
        <Card className="max-w-md w-full bg-card border-border tactical-glow">
          <CardContent className="pt-8 pb-8 text-center space-y-4">
            <Lock className="h-12 w-12 text-primary mx-auto" />
            <h2 className="text-xl font-semibold">Acesso Restrito</h2>
            <p className="text-sm text-muted-foreground">
              Este painel é exclusivo para administradores autorizados.
            </p>
            <Button asChild className="w-full">
              <a href={getLoginUrl()}>Entrar com Manus OAuth</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Not admin
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background tactical-grid flex items-center justify-center">
        <Card className="max-w-md w-full bg-card border-border tactical-glow">
          <CardContent className="pt-8 pb-8 text-center space-y-4">
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto" />
            <h2 className="text-xl font-semibold">Acesso Negado</h2>
            <p className="text-sm text-muted-foreground">
              Apenas administradores podem acessar o painel de auditoria.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background tactical-grid">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <Shield className="h-5 w-5 text-primary" />
            <h1 className="text-lg font-semibold tracking-tight">
              GeoTrace <span className="text-primary">AI</span>
              <span className="text-xs text-muted-foreground ml-2 font-mono">/ Auditoria</span>
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="secondary" className="font-mono text-xs">
              ADMIN
            </Badge>
            <Button variant="ghost" size="sm" asChild>
              <a href="/">← Voltar</a>
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-6 space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-card border-border tactical-glow">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <Users className="h-3.5 w-3.5 text-primary" />
                Total de Visitas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold font-mono">{stats.data?.totalVisits ?? "—"}</p>
            </CardContent>
          </Card>

          <Card className="bg-card border-border tactical-glow">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-[oklch(0.78_0.12_200)]" />
                Visitas Hoje
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold font-mono">{stats.data?.visitsToday ?? "—"}</p>
            </CardContent>
          </Card>

          <Card className="bg-card border-border tactical-glow">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <AlertTriangle className="h-3.5 w-3.5 text-[oklch(0.65_0.2_25)]" />
                Alto Risco
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold font-mono text-[oklch(0.65_0.2_25)]">
                {stats.data?.highRisk ?? "—"}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card border-border tactical-glow">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <Globe className="h-3.5 w-3.5 text-[oklch(0.75_0.15_75)]" />
                Países Únicos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold font-mono">{stats.data?.uniqueCountries ?? "—"}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="bg-card border-border">
          <CardContent className="pt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="Filtrar por IP..."
                  value={filterIp}
                  onChange={(e) => { setFilterIp(e.target.value); setPage(1); }}
                  className="pl-9 bg-background text-sm font-mono"
                />
              </div>
              <Input
                placeholder="Filtrar por cidade..."
                value={filterCity}
                onChange={(e) => { setFilterCity(e.target.value); setPage(1); }}
                className="bg-background text-sm"
              />
              <Select
                value={filterRisk}
                onValueChange={(v) => { setFilterRisk(v === "all" ? "" : v); setPage(1); }}
              >
                <SelectTrigger className="bg-background text-sm">
                  <SelectValue placeholder="Nível de risco" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os riscos</SelectItem>
                  <SelectItem value="Curioso">Curioso</SelectItem>
                  <SelectItem value="Anônimo">Anônimo</SelectItem>
                  <SelectItem value="Suspeito">Suspeito</SelectItem>
                </SelectContent>
              </Select>
              <Input
                placeholder="Tipo de dispositivo..."
                value={filterDevice}
                onChange={(e) => { setFilterDevice(e.target.value); setPage(1); }}
                className="bg-background text-sm"
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setFilterIp("");
                  setFilterCity("");
                  setFilterRisk("");
                  setFilterDevice("");
                  setPage(1);
                }}
                className="h-9"
              >
                Limpar Filtros
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Logs Table */}
        <Card className="bg-card border-border tactical-glow overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="font-mono text-xs">Data/Hora</TableHead>
                  <TableHead className="font-mono text-xs">IP</TableHead>
                  <TableHead className="font-mono text-xs">Localização</TableHead>
                  <TableHead className="font-mono text-xs">Dispositivo</TableHead>
                  <TableHead className="font-mono text-xs">Modelo</TableHead>
                  <TableHead className="font-mono text-xs">Navegador</TableHead>
                  <TableHead className="font-mono text-xs">VPN</TableHead>
                  <TableHead className="font-mono text-xs">GPS</TableHead>
                  <TableHead className="font-mono text-xs">Risco</TableHead>
                  <TableHead className="font-mono text-xs">Score</TableHead>
                  <TableHead className="font-mono text-xs">Foto</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.isLoading ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-8 text-muted-foreground font-mono text-sm">
                      Carregando registros...
                    </TableCell>
                  </TableRow>
                ) : logs.data?.logs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-8 text-muted-foreground font-mono text-sm">
                      Nenhum registro encontrado
                    </TableCell>
                  </TableRow>
                ) : (
                  logs.data?.logs.map((log: any) => (
                    <TableRow key={log.id} className="border-border/50 hover:bg-muted/30">
                      <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                        {log.createdAt ? new Date(log.createdAt).toLocaleString("pt-BR") : "—"}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{log.ip || "—"}</TableCell>
                      <TableCell className="text-xs">
                        {[log.city, log.region, log.countryCode].filter(Boolean).join(", ") || "—"}
                      </TableCell>
                      <TableCell className="text-xs capitalize">{log.deviceType || "—"}</TableCell>
                      <TableCell className="text-xs font-mono">{log.deviceModel || "—"}</TableCell>
                      <TableCell className="text-xs">
                        {log.browser ? `${log.browser} ${log.browserVersion || ""}`.trim() : "—"}
                      </TableCell>
                      <TableCell>
                        {log.isVpn ? (
                          <Badge variant="destructive" className="font-mono text-[10px]">VPN</Badge>
                        ) : log.isProxy ? (
                          <Badge variant="secondary" className="font-mono text-[10px]">Proxy</Badge>
                        ) : log.isHosting ? (
                          <Badge variant="secondary" className="font-mono text-[10px]">Hosting</Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-[10px]">
                        {log.gpsLatitude != null ? (
                          <span className="text-primary">{Number(log.gpsLatitude).toFixed(4)}, {Number(log.gpsLongitude).toFixed(4)}</span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            log.riskLevel === "Suspeito"
                              ? "destructive"
                              : log.riskLevel === "Anônimo"
                              ? "secondary"
                              : "default"
                          }
                          className="font-mono text-xs"
                        >
                          {log.riskLevel || "—"}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{log.riskScore ?? "—"}</TableCell>
                      <TableCell>
                        {log.photoUrl ? (
                          <a href={log.photoUrl} target="_blank" rel="noopener noreferrer">
                            <img src={log.photoUrl} alt="Foto" className="w-8 h-8 rounded object-cover border border-border hover:scale-150 transition-transform" />
                          </a>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border/50">
              <p className="text-xs text-muted-foreground font-mono">
                Página {page} de {totalPages} ({logs.data?.total} registros)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      </main>
    </div>
  );
}
