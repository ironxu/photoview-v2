import React, { useMemo } from 'react'
import { gql, useQuery } from '@apollo/client'
import useMapboxMap from '../mapbox/MapboxMap'
import useAmapMap from '../amap/AmapMap'

export const MAP_CONFIG_QUERY = gql`
  query mapConfiguration {
    mapConfiguration {
      engine
      mapboxToken
      amapToken
    }
  }
`

type UnifiedMapProps = {
  mapboxOptions?: any
  amapOptions?: any
  configureMapbox?: (map: any, mapboxLibrary: any) => void
  configureAmap?: (map: any, amapLibrary: any) => void
}

export const useUnifiedMap = (props: UnifiedMapProps) => {
  const { data: configData, loading } = useQuery(MAP_CONFIG_QUERY, {
    fetchPolicy: 'cache-first',
  })

  const engine = configData?.mapConfiguration?.engine || 'mapbox'

  const mapboxRes = useMapboxMap({
    mapboxOptions: props.mapboxOptions,
    configureMapbox: props.configureMapbox || (() => {}),
  })

  const amapRes = useAmapMap({
    amapOptions: props.amapOptions,
    configureAmap: props.configureAmap || (() => {}),
  })

  return useMemo(() => {
    if (loading) return { loading: true, engine: 'loading', token: null, mapContainer: null, map: null, library: null }
    
    if (engine === 'amap') {
      return {
        loading: false,
        engine: 'amap',
        mapContainer: amapRes.mapContainer,
        map: amapRes.amapMap,
        library: amapRes.amapLibrary,
        token: amapRes.amapToken,
      }
    } else {
      return {
        loading: false,
        engine: 'mapbox',
        mapContainer: mapboxRes.mapContainer,
        map: mapboxRes.mapboxMap,
        library: mapboxRes.mapboxLibrary,
        token: mapboxRes.mapboxToken,
      }
    }
  }, [engine, loading, mapboxRes, amapRes])
}
