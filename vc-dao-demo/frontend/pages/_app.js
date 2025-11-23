import '../styles/globals.css'
import Head from 'next/head'

function MyApp({ Component, pageProps }) {
  return (
    <>
      <Head>
        <title>VC-DAO Fund - Quỹ Đầu Tư Phi Tập Trung</title>
        <meta name="description" content="Quỹ đầu tư mạo hiểm phi tập trung trên Songbird Coston Testnet" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='45' fill='%23334155'/><text x='50' y='62' font-size='44' text-anchor='middle' fill='%23fff' font-family='Inter, sans-serif'>VC</text></svg>" />
      </Head>
      <Component {...pageProps} />
    </>
  )
}

export default MyApp