import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Sem isso, o DOM de um teste fica de pé pro próximo — foi o que causou
// "Found multiple elements" (o botão do teste anterior ainda estava lá).
afterEach(() => {
  cleanup();
});
