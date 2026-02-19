import React, { useRef, useEffect, useReducer } from 'react'
import { useQuery, gql } from '@apollo/client'
import TimelineGroupDate from './TimelineGroupDate'
import PresentView from '../photoGallery/presentView/PresentView'
import useURLParameters from '../../hooks/useURLParameters'
import useScrollPagination from '../../hooks/useScrollPagination'
import PaginateLoader from '../PaginateLoader'
import { useTranslation } from 'react-i18next'
import {
  myTimeline,
  myTimelineVariables,
  myTimeline_myTimeline,
} from './__generated__/myTimeline'
import {
  getActiveTimelineImage as getActiveTimelineMedia,
  timelineGalleryReducer,
} from './timelineGalleryReducer'
import { urlPresentModeSetupHook } from '../photoGallery/mediaGalleryReducer'
import TimelineFilters from './TimelineFilters'
import client from '../../apolloClient'
import { TrashIcon, XIcon, CheckCircleIcon } from '@heroicons/react/outline'
import { useMutation } from '@apollo/client'

export const DELETE_MEDIA_LIST_MUTATION = gql`
  mutation deleteMediaList($ids: [ID!]!) {
    deleteMediaList(ids: $ids) {
      id
    }
  }
`

export const MY_TIMELINE_QUERY = gql`
  query myTimeline(
    $onlyFavorites: Boolean
    $limit: Int
    $offset: Int
    $fromDate: Time
  ) {
    myTimeline(
      onlyFavorites: $onlyFavorites
      fromDate: $fromDate
      paginate: { limit: $limit, offset: $offset }
    ) {
      id
      title
      type
      blurhash
      thumbnail {
        url
        width
        height
      }
      highRes {
        url
        width
        height
      }
      videoWeb {
        url
      }
      favorite
      album {
        id
        title
      }
      date
    }
  }
`

export type TimelineGroup = {
  date: string
  albums: TimelineGroupAlbum[]
}

export type TimelineGroupAlbum = {
  id: string
  title: string
  media: myTimeline_myTimeline[]
}

const TimelineGallery = () => {
  const { t } = useTranslation()

  const { getParam, setParam } = useURLParameters()

  const onlyFavorites = getParam('favorites') == '1' ? true : false
  const setOnlyFavorites = (favorites: boolean) =>
    setParam('favorites', favorites ? '1' : null)

  const filterDate = getParam('date')
  const setFilterDate = (x: string) => setParam('date', x)

  const favoritesNeedsRefresh = useRef(false)

  const [mediaState, dispatchMedia] = useReducer(timelineGalleryReducer, {
    presenting: false,
    timelineGroups: [],
    activeIndex: {
      date: -1,
      album: -1,
      media: -1,
    },
    selectionMode: false,
    selectedMediaIDs: [],
  })

  const { data, error, loading, refetch, fetchMore } = useQuery<
    myTimeline,
    myTimelineVariables
  >(MY_TIMELINE_QUERY, {
    variables: {
      onlyFavorites,
      fromDate: filterDate
        ? `${parseInt(filterDate) + 1}-01-01T00:00:00Z`
        : undefined,
      offset: 0,
      limit: 200,
    },
  })

  const [deleteMediaList] = useMutation(DELETE_MEDIA_LIST_MUTATION)

  const handleBatchDelete = () => {
    const idsToDelete = [...mediaState.selectedMediaIDs]
    if (window.confirm(t('gallery.batch_delete_confirm', 'Are you sure you want to delete {{count}} selected items?', { count: idsToDelete.length }))) {
      deleteMediaList({
        variables: { ids: idsToDelete },
        update: (cache) => {
          idsToDelete.forEach(id => {
            cache.evict({ id: cache.identify({ __typename: 'Media', id }) })
          })
          cache.gc()
        }
      }).then(() => {
        dispatchMedia({ type: 'removeMediaIDs', ids: idsToDelete })
        dispatchMedia({ type: 'toggleSelectionMode' })
      }).catch(err => {
        alert(t('gallery.batch_delete_error', 'Failed to delete media: ') + err.message)
      })
    }
  }

  const { containerElem, finished: finishedLoadingMore } =
    useScrollPagination<myTimeline>({
      loading,
      fetchMore,
      data,
      getItems: data => data.myTimeline,
    })

  useEffect(() => {
    dispatchMedia({
      type: 'replaceTimelineGroups',
      timeline: data?.myTimeline || [],
    })
  }, [data])

  useEffect(() => {
    ; (async () => {
      await client.resetStore()
      await refetch({
        onlyFavorites,
        fromDate: filterDate
          ? `${parseInt(filterDate) + 1}-01-01T00:00:00Z`
          : undefined,
        offset: 0,
        limit: 200,
      })
    })()
  }, [filterDate])

  urlPresentModeSetupHook({
    dispatchMedia,
    openPresentMode: (_event) => {
      dispatchMedia({
        type: 'openPresentMode',
        activeIndex: mediaState.activeIndex,
      })
    },
  })

  useEffect(() => {
    favoritesNeedsRefresh.current = false
    refetch({
      onlyFavorites: onlyFavorites,
    })
  }, [onlyFavorites])

  if (error) {
    return <div>{error.message}</div>
  }

  const timelineGroups = mediaState.timelineGroups.map((_, i) => (
    <TimelineGroupDate
      key={i}
      groupIndex={i}
      mediaState={mediaState}
      dispatchMedia={dispatchMedia}
    />
  ))

  return (
    <div className="overflow-x-hidden relative">
      {mediaState.selectionMode && (
        <div className="sticky top-0 z-50 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 p-4 flex items-center justify-between shadow-md">
          <div className="flex items-center">
            <button
              onClick={() => dispatchMedia({ type: 'toggleSelectionMode' })}
              className="p-2 mr-4 text-gray-500 hover:text-gray-700"
            >
              <XIcon className="w-6 h-6" />
            </button>
            <span className="font-semibold text-lg">
              {t('gallery.selected_count', '{{count}} selected', { count: mediaState.selectedMediaIDs.length })}
            </span>
          </div>
          <div className="flex space-x-4">
            {mediaState.selectedMediaIDs.length > 0 && (
              <button
                onClick={handleBatchDelete}
                className="flex items-center px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
              >
                <TrashIcon className="w-5 h-5 mr-2" />
                {t('gallery.batch_delete', 'Delete Selected')}
              </button>
            )}
            <button
              onClick={() => dispatchMedia({ type: 'clearSelection' })}
              className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              {t('gallery.clear_selection', 'Clear Selection')}
            </button>
            <button
              onClick={() => dispatchMedia({ type: 'selectAll' })}
              className="px-4 py-2 border border-blue-500 text-blue-500 rounded hover:bg-blue-50 dark:hover:bg-blue-900"
            >
              {t('gallery.select_all', 'Select All')}
            </button>
          </div>
        </div>
      )}
      <div className="flex justify-between items-center pr-4">
        <TimelineFilters
          onlyFavorites={onlyFavorites}
          setOnlyFavorites={setOnlyFavorites}
          filterDate={filterDate}
          setFilterDate={setFilterDate}
        />
        {!mediaState.selectionMode && (
          <button
            onClick={() => dispatchMedia({ type: 'toggleSelectionMode' })}
            className="flex items-center px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            <CheckCircleIcon className="w-5 h-5 mr-1" />
            {t('gallery.select_mode', 'Select')}
          </button>
        )}
      </div>
      <div className="-mx-3 flex flex-wrap" ref={containerElem}>
        {timelineGroups}
      </div>
      <PaginateLoader
        active={!finishedLoadingMore && !loading}
        text={t('general.loading.paginate.media', 'Loading more media')}
      />
      {mediaState.presenting && (
        <PresentView
          activeMedia={getActiveTimelineMedia({ mediaState })!}
          dispatchMedia={dispatchMedia}
        />
      )}
    </div>
  )
}

export default TimelineGallery
