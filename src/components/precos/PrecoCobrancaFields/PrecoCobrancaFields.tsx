"use client";

import { withForm } from "@/components/form";
import { Grid, GridItem } from "@/components/form/FormGrid.styles";
import { Text } from "@/components/ui/Text";
import { EMPTY_PRECO_INFO, PERIODO_DIARIA_OPTIONS } from "@/types/preco";
import { formatMinutos } from "../format";
import { Section, SectionTitle } from "../shared/FormSection.styles";

const MAX_VALOR = 9999;
// "9.999,99": tamanho máximo do valor digitado (diária e adicional).
const MAX_DIGITOS_VALOR = 8;
const MAX_TOLERANCIA = 120;

export const PrecoCobrancaFields = withForm({
  defaultValues: EMPTY_PRECO_INFO,
  props: {} as { disabled?: boolean },
  render: function Render({ form, disabled }) {
    return (
      <>
        <Section>
          <SectionTitle>Diária</SectionTitle>
          <Grid>
            <GridItem $span>
              <form.AppField name="periodoDiaria">
                {(field) => (
                  <form.Subscribe selector={(state) => state.values.periodoDiaria}>
                    {(periodo) => (
                      <field.SelectField label="Período da diária" disabled={disabled}>
                        <option value="">Selecione</option>
                        {PERIODO_DIARIA_OPTIONS.map((option) => (
                          <option key={option.minutos} value={option.minutos}>
                            {option.label}
                          </option>
                        ))}
                        {/* Valor já salvo que não está na lista (ex.: tabela antiga): mantém a opção para não perdê-lo. */}
                        {periodo !== "" && !PERIODO_DIARIA_OPTIONS.some((option) => String(option.minutos) === periodo) && (
                          <option value={periodo}>{formatMinutos(Number(periodo))}</option>
                        )}
                      </field.SelectField>
                    )}
                  </form.Subscribe>
                )}
              </form.AppField>
            </GridItem>
            <GridItem>
              <form.AppField name="valorDiaria">
                {(field) => (
                  <field.MoneyField label="Valor da diária" min={0} max={MAX_VALOR} passo={1} maxLength={MAX_DIGITOS_VALOR} disabled={disabled} />
                )}
              </form.AppField>
            </GridItem>
            <GridItem>
              <form.AppField name="valorAdicionalDiaria">
                {(field) => (
                  <field.MoneyField label="Valor adicional da diária" min={0} max={MAX_VALOR} passo={1} maxLength={MAX_DIGITOS_VALOR} disabled={disabled} />
                )}
              </form.AppField>
              <Text variant="muted">Cobrado por hora depois do período da diária.</Text>
            </GridItem>
          </Grid>
        </Section>

        <Section>
          <SectionTitle>Tolerâncias</SectionTitle>
          <Grid>
            <GridItem>
              <form.AppField name="toleranciaEntradaMinutos">
                {(field) => (
                  <field.MinutesField label="Tolerância de entrada" min={0} max={MAX_TOLERANCIA} passo={1} porExtenso={formatMinutos} disabled={disabled} />
                )}
              </form.AppField>
              <Text variant="muted">Minutos iniciais sem cobrança.</Text>
            </GridItem>
            <GridItem>
              <form.AppField name="toleranciaAlteracaoFaixaMinutos">
                {(field) => (
                  <field.MinutesField label="Tolerância de alteração de faixa" min={0} max={MAX_TOLERANCIA} passo={1} porExtenso={formatMinutos} disabled={disabled} />
                )}
              </form.AppField>
              <Text variant="muted">Minutos extras antes de passar para o degrau seguinte.</Text>
            </GridItem>
          </Grid>
        </Section>
      </>
    );
  },
});
