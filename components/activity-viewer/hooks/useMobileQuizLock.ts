import React from 'react'

export function useMobileQuizLock(isActive: boolean) {
  React.useEffect(() => {
    if (!isActive) return

    const originalOverflow = document.body.style.overflow
    let metaTag = document.querySelector('meta[name="viewport"]') as HTMLMetaElement
    let createdMeta = false
    let originalViewport = ''

    if (metaTag) {
      originalViewport = metaTag.getAttribute('content') || ''
      metaTag.setAttribute(
        'content',
        'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0'
      )
    } else {
      createdMeta = true
      metaTag = document.createElement('meta')
      metaTag.name = 'viewport'
      metaTag.content = 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0'
      document.head.appendChild(metaTag)
    }

    return () => {
      document.body.style.overflow = originalOverflow
      if (metaTag) {
        if (createdMeta) {
          metaTag.remove()
        } else if (originalViewport) {
          metaTag.setAttribute('content', originalViewport)
        }
      }
    }
  }, [isActive])
}
