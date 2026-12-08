"use client";

import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useConfiguracao } from "@/components/configuracoes/useConfiguracao";
import { useConexao } from "@/components/configuracoes/useRecebimento";
import { Button } from "@/components/ui/Button";
import { Link } from "@/components/ui/Link";
import { Logo } from "@/components/ui/Logo";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Text } from "@/components/ui/Text";
import { adiarImplantacao, notaFiscalConfigurada } from "@/lib/implantacao";
import { Grupo, Item, Rodape, Tela, Topo } from "./Implantacao.styles";
import { URL_SUPORTE } from "./suporte";
import { useTemTabela } from "./useTemTabela";

export function Inicio() {
  const router = useRouter();
  const { configuracao, carregando } = useConfiguracao();
  const tabela = useTemTabela();
  const conexao = useConexao();
  const notaConfigurada = notaFiscalConfigurada();

  // A API não guarda o progresso: cada passo é lido do que já foi gravado.
  const passos = [
    { titulo: "Cadastro do estacionamento", apoio: "Dados, horário de funcionamento e formas de pagamento", feito: true, href: null, opcional: false },
    { titulo: "Regras do dia a dia", apoio: "Dados pedidos na entrada e serviços", feito: configuracao.alteradoEm !== null, href: "/implantacao?passo=regras", opcional: false },
    { titulo: "Tabela de preços", apoio: "Faixas, diária e tolerâncias", feito: tabela.data === true, href: "/implantacao?passo=precos", opcional: false },
    { titulo: "Nota fiscal de serviço", apoio: "Como você emite a NFS-e", feito: notaConfigurada, href: "/implantacao?passo=nota", opcional: true },
    { titulo: "Receber pagamento online", apoio: "Conectar o Mercado Pago", feito: conexao.data?.conectado === true, href: "/implantacao?passo=pagamento", opcional: true },
  ];
  const feitos = passos.filter((passo) => passo.feito).length;
  const proximo = passos.find((passo) => !passo.feito);
  const continuarPara = proximo?.href;
  const doisPendentes = passos.filter((passo) => !passo.feito && !passo.opcional).length === 2;

  function sair() {
    adiarImplantacao();
    router.push("/patio");
  }

  return (
    <Tela>
      <Topo>
        <Logo align="start" size={28} />
        <Text variant="muted">PRIMEIRO ACESSO</Text>
      </Topo>
      <Grupo>
        <Text variant="heading" as="h1">
          Vamos deixar seu pátio pronto
        </Text>
        <Text variant="muted">
          {doisPendentes ? "Faltam 2 passos: regras do dia a dia e tabela de preços. " : ""}Leva uns 5 minutos e tudo fica salvo se você sair.
        </Text>
      </Grupo>

      {carregando || tabela.isPending ? (
        <Skeleton height="320px" />
      ) : (
        <>
          <Grupo>
            <Text variant="muted">
              PROGRESSO · {feitos} DE {passos.length}
            </Text>
            <ProgressBar value={feitos} max={passos.length} aria-label="Passos concluídos" />
          </Grupo>
          <Grupo>
            {passos.map((passo) => (
              <Item key={passo.titulo} $atual={passo === proximo} {...(passo.href ? { as: NextLink, href: passo.href } : {})}>
                <div>
                  <Text>{passo.titulo}</Text>
                  <Text variant="muted">{passo.apoio}</Text>
                </div>
                {passo.feito ? <StatusBadge tone="success">Feito</StatusBadge> : passo.opcional && <Text variant="muted">Opcional</Text>}
              </Item>
            ))}
          </Grupo>
        </>
      )}

      <Rodape>
        {continuarPara && (
          <Button type="button" onClick={() => router.push(continuarPara)}>
            Continuar: {proximo.titulo}
          </Button>
        )}
        <Button type="button" variant="secondary" onClick={sair}>
          {proximo ? "Fazer depois" : "Ir para o pátio"}
        </Button>
        <Link href={URL_SUPORTE} target="_blank" rel="noopener noreferrer">
          Precisa de ajuda? Fale com o suporte pelo WhatsApp.
        </Link>
      </Rodape>
    </Tela>
  );
}
