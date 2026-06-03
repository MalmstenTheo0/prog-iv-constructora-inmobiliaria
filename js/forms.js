/* BuildCore — Form handlers */

(function () {
  'use strict';

  function initContactForm() {
    const { BuildCoreForms } = window;
    const form = document.getElementById('contact-form');
    if (!form || !BuildCoreForms) return;

    let dirty = false;
    form.addEventListener('input', () => { dirty = true; });
    window.BuildCore.guardUnsavedChanges(() => dirty);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const valid = BuildCoreForms.validateForm(form, {
        nombre: { required: true, requiredMessage: 'Ingresá tu nombre.' },
        email: { required: true, email: true },
        telefono: { required: true, tel: true },
        asunto: { required: true, requiredMessage: 'Seleccioná un asunto.' },
        mensaje: { required: true, minLength: 10, requiredMessage: 'Escribí tu mensaje.' }
      });

      if (!valid) return;

      const btn = form.querySelector('[type="submit"]');
      await BuildCoreForms.runAsyncAction(btn, {
        loadingText: 'Enviando…',
        duration: 1200,
        onComplete: () => {
          BuildCoreForms.showStatus(
            form,
            '¡Mensaje enviado! Te contactaremos dentro de las próximas 24 horas.',
            'success'
          );
          form.reset();
          dirty = false;
        }
      });
    });
  }

  function initPropertyFilters() {
    window.BuildCore.initFilterGroup({
      buttons: document.querySelectorAll('.property-filters .filter-btn'),
      items: document.querySelectorAll('.property-card'),
      itemAttr: 'type',
      emptyEl: document.querySelector('.property-empty')
    });
  }

  function initSearchWizard() {
    const { BuildCoreForms } = window;
    const form = document.getElementById('search-form');
    if (!form || !BuildCoreForms) return;

    const wizard = form.closest('.search-wizard');
    const steps = form.querySelectorAll('.form-step');
    const indicators = wizard?.querySelectorAll('.form-step-indicator') || [];
    const progressFill = document.getElementById('wizard-progress');
    const btnPrev = form.querySelector('.btn-prev');
    const btnNext = form.querySelector('.btn-next');
    const btnSubmit = form.querySelector('.btn-submit');
    let currentStep = 0;
    let dirty = false;

    form.addEventListener('input', () => { dirty = true; });
    window.BuildCore.guardUnsavedChanges(() => dirty);

    const stepRules = [
      {},
      {
        zona: { required: true, requiredMessage: 'Seleccioná una zona.' },
        presupuesto: { required: true, number: true, min: 1 }
      },
      {},
      {
        nombre: { required: true },
        email: { required: true, email: true },
        telefono: { required: true, tel: true }
      }
    ];

    function showStep(index) {
      steps.forEach((step, i) => step.classList.toggle('active', i === index));
      indicators.forEach((indicator, i) => {
        indicator.classList.toggle('active', i === index);
        indicator.classList.toggle('completed', i < index);
      });

      if (progressFill) {
        progressFill.style.width = `${((index + 1) / steps.length) * 100}%`;
      }

      btnPrev.style.display = index === 0 ? 'none' : '';
      btnNext.style.display = index === steps.length - 1 ? 'none' : '';
      btnSubmit.style.display = index === steps.length - 1 ? '' : 'none';
      currentStep = index;
    }

    function getStepErrorEl(stepIndex) {
      return steps[stepIndex]?.querySelector('.form-group .form-error');
    }

    function validateRadioStep(stepIndex, name, message) {
      const checked = form.querySelector(`input[name="${name}"]:checked`);
      const err = getStepErrorEl(stepIndex);
      if (!checked) {
        if (err) err.textContent = message;
        return false;
      }
      if (err) err.textContent = '';
      return true;
    }

    function validateCurrentStep() {
      if (currentStep === 0) {
        return validateRadioStep(0, 'tipo', 'Seleccioná un tipo de propiedad.');
      }
      if (currentStep === 2) {
        return validateRadioStep(2, 'ambientes', 'Indicá la cantidad de ambientes.');
      }

      const rules = stepRules[currentStep];
      if (!rules || Object.keys(rules).length === 0) return true;
      return BuildCoreForms.validateForm(form, rules);
    }

    btnNext?.addEventListener('click', () => {
      if (validateCurrentStep() && currentStep < steps.length - 1) {
        showStep(currentStep + 1);
      }
    });

    btnPrev?.addEventListener('click', () => {
      if (currentStep > 0) showStep(currentStep - 1);
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!validateCurrentStep()) return;

      await BuildCoreForms.runAsyncAction(btnSubmit, {
        loadingText: 'Publicando…',
        duration: 1500,
        onComplete: () => {
          wizard?.querySelector('.search-wizard__top')?.remove();
          form.querySelector('.form-actions')?.remove();
          steps.forEach((step) => step.classList.remove('active'));
          BuildCoreForms.showStatus(
            form,
            '¡Tu búsqueda fue publicada! Los propietarios y agentes de BuildCore recibirán tu perfil y te contactarán con opciones que coincidan.',
            'success'
          );
          dirty = false;
        }
      });
    });

    showStep(0);
  }

  window.BuildCore?.onReady(() => {
    if (!window.BuildCoreForms) return;
    initContactForm();
    initPropertyFilters();
    initSearchWizard();
  });
})();
