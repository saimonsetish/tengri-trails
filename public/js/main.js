// Delete confirmation: any form with data-confirm asks the user before it is submitted.
document.addEventListener('submit', function (event) {
  var form = event.target;
  var message = form.getAttribute('data-confirm');
  if (message && !window.confirm(message)) {
    event.preventDefault(); // user clicked "Cancel": nothing is deleted
  }
});

// Live preview of the image chosen in the trail form (client-side convenience only;
// the server still validates type and size).
var fileInput = document.getElementById('image');
var preview = document.getElementById('image-preview');
if (fileInput && preview) {
  fileInput.addEventListener('change', function () {
    var file = fileInput.files[0];
    if (file && file.type.indexOf('image/') === 0) {
      preview.src = URL.createObjectURL(file);
      preview.classList.remove('d-none');
    }
  });
}
