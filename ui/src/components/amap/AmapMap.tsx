import React, { useState, useRef, useEffect } from 'react'
import { gql, useQuery } from '@apollo/client'
import AMapLoader from '@amap/amap-jsapi-loader'
import styled from 'styled-components'
import { isDarkMode } from '../../theme'

export const MAP_CONFIG_QUERY = gql`
  query mapConfiguration {
    mapConfiguration {
      engine
      mapboxToken
      amapToken
    }
  }
`

const MapContainer = styled.div`
  width: 100%;
  height: 100%;
`

type AmapMapProps = {
  configureAmap(map: any, amapLibrary: any): void
  amapOptions?: any
}

const useAmapMap = ({
  configureAmap,
  amapOptions = {},
}: AmapMapProps) => {
  const [amapLibrary, setAmapLibrary] = useState<any>()
  const mapContainer = useRef<HTMLDivElement | null>(null)
  const map = useRef<any>(null)

  const { data: configData } = useQuery(MAP_CONFIG_QUERY, {
    fetchPolicy: 'cache-first',
  })

  useEffect(() => {
    if (configData?.mapConfiguration?.amapToken) {
      AMapLoader.load({
        key: configData.mapConfiguration.amapToken,
        version: '2.0',
        plugins: ['AMap.Scale', 'AMap.ToolBar', 'AMap.ControlBar', 'AMap.GeoJSON'],
      }).then((AMap) => {
        setAmapLibrary(AMap)
      }).catch(e => {
        console.error('Amap loader error:', e)
      })
    }
  }, [configData])

  useEffect(() => {
    if (
      amapLibrary == null ||
      mapContainer.current == null ||
      map.current != null
    ) {
      return
    }

    map.current = new amapLibrary.Map(mapContainer.current, {
      mapStyle: isDarkMode() ? 'amap://styles/dark' : 'amap://styles/normal',
      zoom: 11,
      ...amapOptions,
    })

    configureAmap(map.current, amapLibrary)
  }, [mapContainer, amapLibrary])

  return {
    mapContainer: <MapContainer ref={mapContainer}></MapContainer>,
    amapMap: map.current,
    amapLibrary,
    amapToken: configData?.mapConfiguration?.amapToken || null,
  }
}

export default useAmapMap
