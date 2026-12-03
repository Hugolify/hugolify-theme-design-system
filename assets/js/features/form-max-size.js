/**
 * Form max size — caps the weight of the files a visitor attaches, loaded when
 * params.form.file.max_size is set. Works with or without params.form.ajax.
 *
 * HTML has no attribute for it: the theme writes the limit, in bytes, in
 * data-max-size on each file field, and the message in data-max-size-error.
 * A file over the limit makes the field invalid, so the browser's own
 * validation blocks the submit and shows the message, as for a required field.
 * The message shows as soon as the file is picked, not only on submit.
 *
 * Without the script the form still posts: the field's hint states the limit.
 *
 * Markup: commons/form.html and commons/form/input.html in hugolify-theme.
 */
document
  .querySelectorAll('input[type="file"][data-max-size]')
  .forEach((input) => {
    const maxSize = Number(input.dataset.maxSize);

    input.addEventListener('change', () => {
      const tooLarge = Array.from(input.files).some(
        (file) => file.size > maxSize
      );
      input.setCustomValidity(tooLarge ? input.dataset.maxSizeError : '');
      if (tooLarge) input.reportValidity();
    });
  });
