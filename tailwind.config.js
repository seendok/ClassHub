export default {
  content: ['./index.html','./src/**/*.{ts,tsx}'],
  darkMode: ['class'],
  theme: { extend: {
    fontFamily: { sans: ['Inter','system-ui','sans-serif'] },
    colors: {
      // Markenrot aus dem ClassHub-Logo
      brand: { 50:'#fff1f3',100:'#ffe1e6',200:'#ffc7d1',300:'#ff94a8',400:'#f8506f',500:'#e8123f',600:'#d90235',700:'#b8022d',800:'#93062a',900:'#7a0a28' },
      // Anthrazit aus dem dunklen Logo (Flächen, Rahmen im Dark Mode)
      ink: { 50:'#f6f7f9',100:'#eceef2',200:'#d5d8e0',300:'#b0b5c2',400:'#848a9b',500:'#5f6577',600:'#3b404d',700:'#262a35',800:'#181b23',900:'#0f1219',950:'#070a13' },
    },
    keyframes: { fade: { from:{opacity:0,transform:'translateY(4px)'}, to:{opacity:1,transform:'none'} } },
    animation: { fade: 'fade .25s ease-out' }
  } }
}
