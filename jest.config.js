// Dos proyectos de Jest:
//  - "stubs": pruebas con Stubs/Mocks, SIN base de datos (rápidas, sin descargas).
//  - "database": integración real con MongoDB en memoria (replica set, necesario para transacciones).
const common = { testEnvironment: 'node', clearMocks: true };
module.exports = {
  testTimeout: 30000,
  projects: [
    { ...common, displayName: 'stubs', testMatch: ['<rootDir>/tests/**/*.stub.test.js'] },
    {
      ...common,
      displayName: 'database',
      testMatch: ['<rootDir>/tests/**/*.test.js'],
      testPathIgnorePatterns: ['/node_modules/', '\\.stub\\.test\\.js$'],
      setupFilesAfterEnv: ['<rootDir>/tests/setup.js']
    }
  ]
};
