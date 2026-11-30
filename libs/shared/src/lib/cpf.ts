export function normalizarCpf(cpf: string): string {
  return cpf.replace(/\D/g, '');
}

export function isValidCpf(cpf: string): boolean {
  const digits = normalizarCpf(cpf);
  if (digits.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;

  const calcularDigitoVerificador = (base: string) => {
    let soma = 0;
    let peso = base.length + 1;
    for (const char of base) {
      soma += Number(char) * peso;
      peso--;
    }
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };

  const base = digits.slice(0, 9);
  const digito1 = calcularDigitoVerificador(base);
  const digito2 = calcularDigitoVerificador(base + digito1);

  return digits === `${base}${digito1}${digito2}`;
}
