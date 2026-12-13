export default {
  content: ['./index.html','./src/**/*.{ts,tsx}'],
  darkMode: ['class'],
  theme: { extend: {
    fontFamily: { sans: ['Inter','system-ui','sans-serif'] },
    colors: { navy: { 50:'#eef2f8',100:'#d9e1ef',200:'#b3c3df',300:'#8098c4',400:'#4f6ea6',500:'#2f4f8a',600:'#203c70',700:'#182e57',800:'#122340',900:'#0c182d',950:'#070f1d' } },
    keyframes: { fade: { from:{opacity:0,transform:'translateY(4px)'}, to:{opacity:1,transform:'none'} } },
    animation: { fade: 'fade .25s ease-out' }
  } }
}
