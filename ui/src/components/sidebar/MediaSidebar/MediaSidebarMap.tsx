import React from 'react'
import { useTranslation } from 'react-i18next'
import { isNil } from '../../../helpers/utils'
import { useUnifiedMap } from '../../map/Map'
import { SidebarSection, SidebarSectionTitle } from '../SidebarComponents'
import { sidebarMediaQuery_media_exif_coordinates } from './__generated__/sidebarMediaQuery'

type MediaSidebarMapProps = {
  coordinates: sidebarMediaQuery_media_exif_coordinates
}

const MediaSidebarMap = ({ coordinates }: MediaSidebarMapProps) => {
  const { t } = useTranslation()

  const { mapContainer, token, loading } = useUnifiedMap({
    mapboxOptions: {
      interactive: false,
      zoom: 12,
      center: [coordinates.longitude, coordinates.latitude],
    },
    amapOptions: {
      zoom: 12,
      center: [coordinates.longitude, coordinates.latitude],
      dragEnable: false,
      zoomEnable: false,
    },
    configureMapbox: (map, mapboxLibrary) => {
      const centerMarker = new mapboxLibrary.Marker({
        color: 'red',
        scale: 0.8,
      })
      centerMarker.setLngLat([coordinates.longitude, coordinates.latitude])
      centerMarker.addTo(map)
    },
    configureAmap: (map, amapLibrary) => {
      const marker = new amapLibrary.Marker({
        position: [coordinates.longitude, coordinates.latitude],
      })
      map.add(marker)
    },
  })

  if (loading || isNil(token)) {
    return null
  }

  return (
    <SidebarSection>
      <SidebarSectionTitle>
        {t('sidebar.location.title', 'Location')}
      </SidebarSectionTitle>
      <div className="w-full h-64">{mapContainer}</div>
    </SidebarSection>
  )
}

export default MediaSidebarMap
