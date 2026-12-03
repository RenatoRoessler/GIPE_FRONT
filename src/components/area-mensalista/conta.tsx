"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Input } from "@/components/ui/Input";
import { Toast } from "@/components/ui/Toast";
import { LOGIN_MENSALISTA } from "@/lib/api/clientMensalista";
import type { ApiError } from "@/lib/api/errors";
import { sair, trocarSenha } from "@/lib/api/services/areaMensalistaAcesso";
import { lerRefreshToken } from "@/lib/mensalistaSessao";
import { errosPorCampo, trocarSenhaSchema } from "@/lib/schemas/areaMensalista";
import { BotaoLink, Cartao, Estreito, Formulario, Legenda, TextoLink } from "./Area.styles";
import { Consulta, ListaDados, TituloTela } from "./comum";
import { useConta } from "./queries";

export function ContaTela() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const conta = useConta();
  const [confirmando, setConfirmando] = useState(false);
  const saida = useMutation<void, ApiError>({
    mutationFn: sair,
    onSettled: () => {
      queryClient.clear();
      router.replace(LOGIN_MENSALISTA);
    },
  });

  return (
    <Estreito>
      <TituloTela>Conta</TituloTela>
      <Consulta query={conta}>
        {(c) => (
          <Cartao>
            <ListaDados
              itens={[
                ["Nome", c.nome],
                [c.tipoPessoa === 2 ? "CNPJ" : "CPF", c.documentoMascarado],
                ["E-mail de acesso", c.emailMascarado],
                ["Este aparelho", lerRefreshToken() ? "Conectado por 90 dias" : "Pede a senha ao expirar"],
              ]}
            />
          </Cartao>
        )}
      </Consulta>
      <BotaoLink $secundario href="/mensalista/conta/senha">
        Trocar senha
      </BotaoLink>
      <Button type="button" variant="secondary" disabled={saida.isPending} onClick={() => setConfirmando(true)}>
        Sair
      </Button>
      {confirmando && (
        <ConfirmDialog
          title="Sair deste aparelho?"
          message="Para entrar de novo, você vai precisar do documento e da senha."
          confirmLabel="Sim, sair"
          cancelLabel="Cancelar"
          onCancel={() => setConfirmando(false)}
          onConfirm={() => {
            setConfirmando(false);
            saida.mutate();
          }}
        />
      )}
    </Estreito>
  );
}

const VAZIO = { senhaAtual: "", senha: "", repeticao: "" };

export function TrocarSenhaTela() {
  const [valores, setValores] = useState(VAZIO);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [trocada, setTrocada] = useState(false);
  const troca = useMutation<void, ApiError>({
    mutationFn: () => trocarSenha(valores.senhaAtual, valores.senha),
    onSuccess: () => {
      setValores(VAZIO);
      setTrocada(true);
    },
  });

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    const resultado = trocarSenhaSchema.safeParse(valores);
    setErros(errosPorCampo(resultado));
    if (resultado.success) troca.mutate();
  }

  const campo = (nome: keyof typeof VAZIO, rotulo: string, autoComplete: string) => (
    <Input
      label={rotulo}
      type="password"
      autoComplete={autoComplete}
      value={valores[nome]}
      error={erros[nome]}
      onChange={(e) => setValores((atual) => ({ ...atual, [nome]: e.target.value }))}
    />
  );

  return (
    <Estreito>
      <TextoLink href="/mensalista/conta">‹ Voltar</TextoLink>
      <TituloTela>Trocar senha</TituloTela>
      <Legenda>Os outros aparelhos conectados serão desconectados.</Legenda>
      <Formulario noValidate onSubmit={enviar}>
        {campo("senhaAtual", "Senha atual", "current-password")}
        {campo("senha", "Nova senha", "new-password")}
        {campo("repeticao", "Repita a nova senha", "new-password")}
        {troca.error && <ErrorBanner role="alert">{troca.error.message}</ErrorBanner>}
        <Button type="submit" disabled={troca.isPending}>
          {troca.isPending ? "Salvando…" : "Trocar senha"}
        </Button>
      </Formulario>
      {trocada && <Toast message="Senha trocada. Os outros aparelhos foram desconectados." onDismiss={() => setTrocada(false)} />}
    </Estreito>
  );
}
