export type Onboarding = {
  visualizado: boolean;
  dataVisualizacao: string | null;
  // Verdadeiro enquanto o primeiro acesso guiado (implantação) ainda não foi concluído.
  implantacao: boolean;
};
