describe('Navegación Módulos y Perfil (E2E Cypress)', () => {
  beforeEach(() => {
    cy.intercept('GET', '**/profile/me', {
      statusCode: 200,
      body: {
        userId: 'usr_test_123',
        email: 'santiagogalan13@gmail.com',
        fullName: 'Santiago Galán',
        specialty: 'Radiología',
        organization: 'OnlineExpansions',
        preferredLanguage: 'es',
      },
    }).as('getProfile');

    cy.intercept('GET', '**/transcription/verify-my-jobs', {
      statusCode: 200,
      body: [],
    }).as('verifyJobs');

    cy.intercept('GET', '**/transcription/history', {
      statusCode: 200,
      body: [],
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
              fullName: 'Santiago Galán',
            },
          }),
        );
      },
    });
  });

  it('1. Navega a la vista de Dictado', () => {
    cy.get('.main-nav').contains('Dictado').click();
    cy.url().should('include', '/modules/dictado');
    cy.contains('h1', 'Dictado y Transcripción Médica');
    cy.get('#dictation-language').should('be.visible');
  });

  it('3. Navega a la vista de Historial de Sesiones', () => {
    cy.get('.main-nav').contains('Historial').click();
    cy.url().should('include', '/modules/historial');
    cy.contains('h1', 'Historial de Sesiones');
    cy.get('#search-input').should('be.visible');
  });

  it('4. Navega a Editar Perfil al pulsar en la insignia de usuario', () => {
    cy.get('.user-badge').click();
    cy.url().should('include', '/profile/edit');
    cy.contains('h1', 'Editar Perfil de Usuario');
    cy.get('.editor-grid', { timeout: 8000 }).should('be.visible');
  });
});
