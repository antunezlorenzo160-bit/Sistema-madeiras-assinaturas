// CRM uses normal page scrolling on all screen sizes.
function mountCrmLayoutV955(){
 document.body.classList.remove('crm-fixed-v955');
 document.documentElement.classList.remove('crm-fixed-v955');
 document.getElementById('crmBoardV913')?.style.removeProperty('height');
}
setTimeout(mountCrmLayoutV955,0);
