import Link from 'next/link'

interface LogoProps {
  size?: 'small' | 'medium' | 'large'
  className?: string
}

export default function Logo({ size = 'medium', className = '' }: LogoProps) {
  const sizes = {
    small: 'h-10', // ~40px height for mobile
    medium: 'h-16', // ~64px height for desktop
    large: 'h-20' // ~80px height for larger displays
  }

  return (
    <Link href="/" className={`flex items-center ${className}`}>
      <div className={`${sizes[size]} flex flex-col justify-center`}>
        {/* SVG Logo */}
        <svg 
          viewBox="0 0 180 80" 
          className={`${sizes[size]} w-auto`}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Background for ampersand */}
          <circle cx="140" cy="50" r="12" fill="#E8BA38" opacity="0.2" />
          
          {/* "Bedz" - Main text */}
          <text 
            x="10" 
            y="35" 
            fontFamily="Lobster, cursive" 
            fontSize="28" 
            fill="#624892" 
            fontWeight="400"
            style={{
              textShadow: '0 1px 2px rgba(0,0,0,0.1)'
            }}
          >
            Bedz
          </text>
          
          {/* "& Buttunz" - Secondary text */}
          <text 
            x="40" 
            y="60" 
            fontFamily="Lobster, cursive" 
            fontSize="18" 
            fill="#624892" 
            fontWeight="400"
            style={{
              textShadow: '0 1px 2px rgba(0,0,0,0.1)'
            }}
          >
            & Buttunz
          </text>
          
          {/* Decorative swash under "Bedz" */}
          <path 
            d="M 15 40 Q 30 45 45 38" 
            stroke="#E8BA38" 
            strokeWidth="2" 
            fill="none" 
            opacity="0.6"
          />
        </svg>
      </div>
    </Link>
  )
}

// Alternative pure CSS version for better browser compatibility
export function CSSLogo({ size = 'medium', className = '', withLink = true }: LogoProps & { withLink?: boolean }) {
  const sizeClasses = {
    small: { 
      main: 'text-xl', 
      sub: 'text-xs',
      ampersand: 'w-4 h-4 text-xs'
    }, // Mobile - ~40px height
    medium: { 
      main: 'text-3xl', 
      sub: 'text-base',
      ampersand: 'w-6 h-6 text-sm'
    }, // Desktop - ~64px height
    large: { 
      main: 'text-4xl', 
      sub: 'text-lg',
      ampersand: 'w-7 h-7 text-base'
    } // Large screens - ~80px height
  }

  const currentSize = sizeClasses[size]

  const logoContent = (
      <div className="relative flex flex-col justify-center leading-none">
        {/* Main "Bedz" */}
        <div 
          className={`${currentSize.main} font-bold tracking-wide relative`}
          style={{ 
            fontFamily: 'Lobster, cursive',
            color: '#624892',
            textShadow: '0 1px 3px rgba(0,0,0,0.2)',
            lineHeight: '0.9'
          }}
        >
          Bedz
          {/* Decorative swash */}
          <div 
            className="absolute -bottom-1 left-0 w-12 h-0.5 rounded-full"
            style={{ backgroundColor: '#E8BA38', opacity: 0.7 }}
          />
        </div>
        
        {/* "& Buttunz" */}
        <div 
          className={`${currentSize.sub} font-medium flex items-center ml-4 -mt-1`}
          style={{ 
            fontFamily: 'Lobster, cursive',
            color: '#624892',
            textShadow: '0 1px 2px rgba(0,0,0,0.15)'
          }}
        >
          <span 
            className={`inline-flex items-center justify-center ${currentSize.ampersand} rounded-full mr-1 font-bold`}
            style={{ 
              backgroundColor: '#E8BA38', 
              color: '#624892',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}
          >
            &
          </span>
          Buttunz
        </div>
      </div>
  )

  if (withLink) {
    return (
      <Link href="/" className={`flex items-center ${className}`}>
        {logoContent}
    </Link>
    )
  }

  return (
    <div className={`flex items-center ${className}`}>
      {logoContent}
    </div>
  )
} 