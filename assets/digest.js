
(function(){
  document.querySelectorAll('form.digest-form[data-kit-pending]').forEach(function(f){
    f.addEventListener('submit', function(ev){
      ev.preventDefault();
      var box = f.parentElement.querySelector('.digest-msg');
      if (box) { box.hidden = false; box.textContent = 'Email signup is not open yet. Please check back soon.'; }
    });
  });
})();
