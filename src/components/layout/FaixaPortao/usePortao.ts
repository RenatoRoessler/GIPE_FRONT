"use client";

import { useState, type FormEvent } from "react";
import { usePatio } from "@/components/patio/usePatio";
import { useVeiculoModais } from "@/components/veiculos/VeiculoModais";
import { isValidPlaca, normalizePlaca } from "@/lib/placa";

// Placa digitada + o que fazer com ela: entrada (já preenchida) ou saída direta, conforme o veículo esteja ou não no pátio.
// Usado pela faixa do portão (cabeçalho) e pelo Balcão, que têm o mesmo comportamento.
export function usePortao() {
  const { abrirEntrada, abrirSaida, abrirEntradaComPlaca, abrirSaidaDireta } = useVeiculoModais();
  const patio = usePatio();
  const [placa, setPlaca] = useState("");
  const [invalida, setInvalida] = useState(false);

  const completa = isValidPlaca(placa);
  const noPatio = completa ? patio.data?.find((veiculo) => veiculo.placa === placa) : undefined;

  function limpar() {
    setPlaca("");
    setInvalida(false);
  }

  function mudarPlaca(valor: string) {
    setPlaca(normalizePlaca(valor));
    setInvalida(false);
  }

  function entrada() {
    if (completa) {
      abrirEntradaComPlaca(placa);
    } else {
      abrirEntrada();
    }
    limpar();
  }

  function saida() {
    if (noPatio) {
      abrirSaidaDireta({ tipo: "placa", valor: noPatio.placa });
    } else {
      abrirSaida();
    }
    limpar();
  }

  // Enter: placa vazia abre a entrada em branco; incompleta marca o erro; no pátio vai à saída; senão, à entrada.
  function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (placa === "") {
      entrada();
    } else if (!completa) {
      setInvalida(true);
    } else if (noPatio) {
      saida();
    } else {
      entrada();
    }
  }

  return { placa, mudarPlaca, invalida, entrada, saida, enviar, patio };
}
