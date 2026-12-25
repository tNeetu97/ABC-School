const images=[
    "/image/Capture1.PNG",
    "/image/Capture2.PNG",
    "/image/Capture3.PNG",
    "/image/Capture4.PNG"

];
let index=0;
const slideImage=document.getElementById("slideImage");
setInterval(()=>{
    index=(index+1)%images.length;
    slideImage.src=images[index];
     
},3000);