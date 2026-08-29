describe('Funcionalidades de los Módulos (E2E Cypress)', () => {
  beforeEach(() => {
    cy.intercept('GET', '**/profile/me', {
      statusCode: 200,
      body: {
        userId: 'usr_test_123',
        email: 'santiagogalan13@gmail.com',
        fullName: 'Santiago Galán',
      },
    }).as('getProfile');

    cy.intercept('GET', '**/transcription/verify-my-jobs', {
      statusCode: 200,
      body: [],
    }).as('verifyJobs');

    cy.intercept('GET', '**/transcription/history', {
      statusCode: 200,
      body: [
        {
          id: 'trans_1001',
          title: 'Consulta Cardiología #1',
          type: 'dictation',
          status: 'completed',
          createdAt: '2026-08-29T10:00:00Z',
          blocks: [
            { id: 'b1', speaker: 'Hablante 1', text: 'Informe médico del paciente', timestamp: '00:01' },
          ],
        },
      ],
    }).as('getHistory');

    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.setItem(
          'invox-session',
          JSON.stringify({
            token: 'test-jwt-token-12345',
            profile: {
              userId: 'usr_test_123',
              email: 'santiagogalan13@gmail.com',
            },
          }),
        );
      },
    });
  });

  it('1. Módulo Dictado: permite cambiar idioma y nombres de hablantes', () => {
    cy.visit('/modules/dictado');
    cy.get('#dictation-language').select('en');
    cy.get('#dictation-language').should('have.value', 'en');
    cy.get('input.speaker-name-input').first().clear().type('Dr. Santiago Galán');
    cy.get('input.speaker-name-input').first().should('have.value', 'Dr. Santiago Galán');
  });

  it('2. Módulo Historial: permite filtrar registros por búsqueda', () => {
    cy.visit('/modules/historial');
    cy.get('#search-input', { timeout: 8000 }).should('be.visible').type('Consulta');
    cy.get('#search-input').should('have.value', 'Consulta');
  });
});
